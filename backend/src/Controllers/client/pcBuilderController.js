import mongoose from 'mongoose';
import { Component, Category, SavedBuild } from '../../Config/models.js';
import { toJSON } from '../../Config/helpers.js';

// ─── Mapping catégories (FR/EN/accents) ──────────────────────────────────────
const categoryAliases = {
  processeurs: ['processeurs', 'cpu', 'processor', 'processeur'],
  'cartes mères': ['cartes mères', 'motherboard', 'cartes meres', 'carte mère'],
  'mémoire ram': ['mémoire ram', 'ram', 'memory'],
  'cartes graphiques': ['cartes graphiques', 'gpu', 'video card', 'carte graphique'],
  stockage: ['stockage', 'storage', 'ssd', 'hdd'],
  alimentation: ['alimentation', 'psu', 'power supply'],
  boîtiers: ['boîtiers', 'boitiers', 'case', 'chassis', 'boîtier'],
};

// ─── GET /api/pcBuild/step/:categoryName ──────────────────────────────────────
export const getComponentsForStep = async (req, res) => {
  try {
    const { categoryName } = req.params;
    const { cpuId, moboId, gpuId } = req.query;

    const normalizedCat = categoryName.toLowerCase();
    const searchNames = categoryAliases[normalizedCat] || [categoryName];

    console.log(`[PCBuilder] Catégorie: ${categoryName} → cherche: ${searchNames.join(', ')}`);

    // Trouver les catégories correspondantes en DB
    const categories = await Category.find({
      name: { $in: searchNames.map((n) => new RegExp(`^${n}$`, 'i')) },
    });

    if (!categories.length) {
      return res.status(404).json({ message: `Catégorie "${categoryName}" introuvable` });
    }
    const categoryIds = categories.map((c) => c._id);

    // Filtre de base
    let filter = {
      categoryId: { $in: categoryIds },
      isActive: true,
      stock: { $gt: 0 },
    };

    // ── Compatibilité : Carte mère ↔ CPU (socket) ──────────────────────────
    if (['motherboard', 'cartes mères'].includes(normalizedCat) && cpuId) {
      const cpu = await Component.findById(cpuId);
      if (cpu?.specifications?.socket) {
        filter['specifications.socket'] = cpu.specifications.socket;
      }
    }

    // ── Compatibilité : RAM ↔ Carte mère (type mémoire) ───────────────────
    if (['ram', 'mémoire ram'].includes(normalizedCat) && moboId) {
      const mobo = await Component.findById(moboId);
      if (mobo?.specifications?.memoryType) {
        filter['specifications.type'] = mobo.specifications.memoryType;
      }
    }

    // ── Compatibilité : PSU ↔ CPU + GPU (wattage) ─────────────────────────
    if (['psu', 'alimentation'].includes(normalizedCat) && cpuId && gpuId) {
      const [cpu, gpu] = await Promise.all([
        Component.findById(cpuId),
        Component.findById(gpuId),
      ]);
      if (cpu && gpu) {
        const cpuTdp = parseInt(cpu.specifications?.tdp) || 65;
        const gpuTdp = parseInt(gpu.specifications?.tdp) || 0;
        const minWattage = (cpuTdp + gpuTdp) * 1.5;
        filter['specifications.wattage'] = { $gte: minWattage };
      }
    }

    // ── Compatibilité : Boîtier ↔ Carte mère + GPU ────────────────────────
    if (['case', 'boîtiers', 'boitiers'].includes(normalizedCat) && moboId && gpuId) {
      const [mobo, gpu] = await Promise.all([
        Component.findById(moboId),
        Component.findById(gpuId),
      ]);
      if (mobo && gpu) {
        const formFactor = mobo.specifications?.formFactor;
        const gpuLength = parseInt(gpu.specifications?.length) || 0;
        if (formFactor) {
          filter['specifications.motherboardSupport'] = formFactor;
        }
        if (gpuLength) {
          filter['specifications.maxGPULength'] = { $gte: gpuLength };
        }
      }
    }

    const components = await Component.find(filter).populate('categoryId', 'name description');

    console.log(`[PCBuilder] ${components.length} composants trouvés.`);
    return res.status(200).json(components.map((c) => toJSON(c)));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur lors du filtrage des composants.' });
  }
};

// ─── POST /api/pcBuild/save ────────────────────────────────────────────────────
export const saveCompleteBuild = async (req, res) => {
  try {
    const { name, componentIds } = req.body;
    const userId = req.user._id;

    // Récupérer les composants pour calculer le prix total côté serveur
    const selectedComponents = await Component.find({ _id: { $in: componentIds } });

    const totalPrice = selectedComponents.reduce((sum, comp) => {
      return sum + parseFloat(comp.price?.toString() || '0');
    }, 0);

    const newBuild = await SavedBuild.create({
      name,
      total_price: mongoose.Types.Decimal128.fromString(String(totalPrice)),
      userId,
      components: componentIds,
    });

    return res.status(201).json({ message: 'Build sauvegardé !', data: toJSON(newBuild) });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: 'Un build avec ce nom existe déjà pour votre compte.' });
    }
    console.error(error);
    return res.status(500).json({ message: 'Erreur serveur lors de la sauvegarde.' });
  }
};
