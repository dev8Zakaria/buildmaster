import mongoose from 'mongoose';
import { Component } from '../../Config/models.js';
import { removeImageFromCloudinary } from '../../Middlewares/cloudinary.js';
import { generateEmbedding } from '../../Services/AIService.js';
import { toJSON } from '../../Config/helpers.js';

// ─── Helper : populate category ───────────────────────────────────────────────
const withCategory = (query) => query.populate('categoryId', 'name description');

// ─── 1. CRÉER UN COMPOSANT ────────────────────────────────────────────────────
export const createComponent = async (req, res) => {
  try {
    const { name, brand, price, stock, categoryId, specifications } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "L'image du composant est obligatoire." });
    }
    if (!categoryId) {
      return res.status(400).json({ error: 'La catégorie est obligatoire' });
    }

    let specsParsed = {};
    try {
      if (specifications) specsParsed = JSON.parse(specifications);
    } catch {
      return res.status(400).json({ error: 'Format JSON invalide pour specifications' });
    }

    const newComponent = await Component.create({
      name,
      brand,
      price: mongoose.Types.Decimal128.fromString(String(parseFloat(price))),
      stock: parseInt(stock) || 0,
      categoryId,
      specifications: specsParsed,
      ImageUrl: req.file ? req.file.path : null,
    });

    const populated = await withCategory(Component.findById(newComponent._id));

    // Auto-vectorisation
    try {
      const embeddingText = `Category: ${populated.categoryId.name}, Product: ${populated.name}, Brand: ${populated.brand}, Specs: ${JSON.stringify(populated.specifications)}`;
      const vector = await generateEmbedding(embeddingText);
      await Component.findByIdAndUpdate(newComponent._id, { embedding: vector });
      console.log(`✅ Auto-vectorized: ${populated.name}`);
    } catch (vError) {
      console.error('Vectorization failed but component created:', vError.message);
    }

    return res.status(201).json({ message: 'Composant créé', component: toJSON(populated) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur lors de la création', details: error.message });
  }
};

// ─── 2. TOUS LES COMPOSANTS ───────────────────────────────────────────────────
export const getAllComponents = async (req, res) => {
  try {
    const components = await withCategory(Component.find()).lean();
    return res.status(200).json(
      components.map((c) => ({ ...c, price: parseFloat(c.price?.toString() || '0') }))
    );
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur récupération' });
  }
};

// ─── 3. UN COMPOSANT PAR ID ───────────────────────────────────────────────────
export const getComponentById = async (req, res) => {
  try {
    const { id } = req.params;
    const component = await withCategory(Component.findById(id));

    if (!component) {
      return res.status(404).json({ message: 'Composant introuvable' });
    }

    return res.status(200).json(toJSON(component));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur récupération' });
  }
};

// ─── 4. COMPOSANTS PAR CATÉGORIE ──────────────────────────────────────────────
export const getComponentsByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    const components = await withCategory(Component.find({ categoryId }));

    if (!components.length) {
      return res.status(404).json({ message: 'Aucun composant trouvé pour cette catégorie' });
    }

    return res.status(200).json(components.map((c) => toJSON(c)));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur lors de la récupération par catégorie' });
  }
};

// ─── 5. COMPOSANTS RÉCENTS (10 derniers actifs) ────────────────────────────────
export const getRecentComponents = async (req, res) => {
  try {
    const recentComponents = await withCategory(
      Component.find({ isActive: true }).sort({ createdAt: -1 }).limit(10)
    );

    return res.status(200).json(recentComponents.map((c) => toJSON(c)));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur lors de la récupération des nouveautés' });
  }
};

// ─── 6. MODIFIER UN COMPOSANT ─────────────────────────────────────────────────
export const updateComponent = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, brand, price, stock, categoryId, specifications, isActive } = req.body;

    const existing = await Component.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Composant introuvable' });
    }

    const updateData = {};
    if (name !== undefined) updateData.name = name;
    if (brand !== undefined) updateData.brand = brand;
    if (price !== undefined) updateData.price = mongoose.Types.Decimal128.fromString(String(parseFloat(price)));
    if (stock !== undefined) updateData.stock = parseInt(stock);
    if (categoryId !== undefined) updateData.categoryId = categoryId;
    if (isActive !== undefined) updateData.isActive = isActive === 'true' || isActive === true;

    if (specifications) {
      try {
        updateData.specifications =
          typeof specifications === 'string' ? JSON.parse(specifications) : specifications;
      } catch {
        return res.status(400).json({ error: 'Format JSON invalide pour specifications' });
      }
    }

    // Gestion de l'image
    if (req.file) {
      await removeImageFromCloudinary(existing.ImageUrl);
      updateData.ImageUrl = req.file.path;
    }

    const updatedComponent = await withCategory(
      Component.findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
    );

    // Re-vectorisation si champs sémantiques changés
    if (name || brand || specifications || categoryId) {
      try {
        const embeddingText = `Category: ${updatedComponent.categoryId.name}, Product: ${updatedComponent.name}, Brand: ${updatedComponent.brand}, Specs: ${JSON.stringify(updatedComponent.specifications)}`;
        const vector = await generateEmbedding(embeddingText);
        await Component.findByIdAndUpdate(id, { embedding: vector });
        console.log(`✅ Re-vectorized: ${updatedComponent.name}`);
      } catch (vError) {
        console.error('Re-vectorization failed:', vError.message);
      }
    }

    return res.status(200).json({ message: 'Mise à jour réussie', component: toJSON(updatedComponent) });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur mise à jour' });
  }
};

// ─── 7. SUPPRIMER UN COMPOSANT ────────────────────────────────────────────────
export const deleteComponent = async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await Component.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Composant introuvable' });
    }

    // Supprimer l'image Cloudinary
    await removeImageFromCloudinary(existing.ImageUrl);

    await Component.findByIdAndDelete(id);
    return res.status(200).json({ message: 'Composant supprimé' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur suppression' });
  }
};
