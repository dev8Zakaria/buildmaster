import { Category, Component } from '../../Config/models.js';

// ─── 1. CRÉER UNE CATÉGORIE ───────────────────────────────────────────────────
export const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Le nom de la catégorie est obligatoire' });
    }

    const existing = await Category.findOne({ name });
    if (existing) {
      return res.status(400).json({ error: 'Cette catégorie existe déjà' });
    }

    const category = await Category.create({ name, description });
    return res.status(201).json({ message: 'Catégorie créée', category });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur serveur' });
  }
};

// ─── 2. TOUTES LES CATÉGORIES ─────────────────────────────────────────────────
export const getAllCategories = async (req, res) => {
  try {
    const categories = await Category.find().lean();

    // Ajouter le nombre de composants pour chaque catégorie
    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const count = await Component.countDocuments({ categoryId: cat._id });
        return { ...cat, _count: { components: count } };
      })
    );

    return res.status(200).json(categoriesWithCount);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur récupération' });
  }
};

// ─── 3. UNE CATÉGORIE PAR ID (avec ses composants) ────────────────────────────
export const getCategoryById = async (req, res) => {
  try {
    const { id } = req.params;
    const category = await Category.findById(id).lean();

    if (!category) {
      return res.status(404).json({ message: 'Catégorie introuvable' });
    }

    const components = await Component.find({ categoryId: id }).lean();
    return res.status(200).json({ ...category, components });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur récupération' });
  }
};

// ─── 4. MODIFIER UNE CATÉGORIE ────────────────────────────────────────────────
export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const updated = await Category.findByIdAndUpdate(
      id,
      { name, description },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'Catégorie introuvable' });
    }

    return res.status(200).json({ message: 'Catégorie mise à jour', category: updated });
  } catch (error) {
    console.error(error);
    // Duplicate key error
    if (error.code === 11000) {
      return res.status(400).json({ error: 'Ce nom de catégorie est déjà utilisé' });
    }
    return res.status(500).json({ error: 'Erreur mise à jour' });
  }
};

// ─── 5. SUPPRIMER UNE CATÉGORIE ───────────────────────────────────────────────
export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;

    const hasComponents = await Component.countDocuments({ categoryId: id });
    if (hasComponents > 0) {
      return res.status(400).json({
        error:
          'Impossible de supprimer cette catégorie car elle contient des composants. Supprimez ou déplacez les composants d\'abord.',
      });
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: 'Catégorie introuvable' });
    }

    return res.status(200).json({ message: 'Catégorie supprimée' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: 'Erreur suppression' });
  }
};
