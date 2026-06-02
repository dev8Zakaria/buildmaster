import mongoose from 'mongoose';
import { SavedBuild, Component } from '../../Config/models.js';
import { toJSON } from '../../Config/helpers.js';

// ─── GET /api/pcBuild/ ────────────────────────────────────────────────────────
export const getAllSavedBuilds = async (req, res) => {
  try {
    const userId = req.user._id;

    const builds = await SavedBuild.find({ userId })
      .sort({ createdAt: -1 })
      .select('name total_price createdAt');

    return res.status(200).json(builds.map((b) => toJSON(b)));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur lors de la récupération de la liste.' });
  }
};

// ─── GET /api/pcBuild/:id ─────────────────────────────────────────────────────
export const getSavedBuildById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const build = await SavedBuild.findOne({ _id: id, userId }).populate(
      'components',
      'name brand price ImageUrl specifications categoryId'
    );

    if (!build) {
      return res.status(404).json({ message: 'Build non trouvé ou accès refusé.' });
    }

    return res.status(200).json(toJSON(build));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur lors de la récupération du build.' });
  }
};

// ─── PUT /api/pcBuild/:id ─────────────────────────────────────────────────────
export const updateSavedBuild = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, componentIds } = req.body;
    const userId = req.user._id;

    const existingBuild = await SavedBuild.findOne({ _id: id, userId });
    if (!existingBuild) {
      return res.status(404).json({ message: 'Build non trouvé ou accès refusé.' });
    }

    // Recalcul du prix total à partir des nouveaux composants
    const components = await Component.find({ _id: { $in: componentIds } });
    const newTotalPrice = components.reduce(
      (sum, comp) => sum + parseFloat(comp.price?.toString() || '0'),
      0
    );

    const updatedBuild = await SavedBuild.findByIdAndUpdate(
      id,
      {
        name,
        total_price: mongoose.Types.Decimal128.fromString(String(newTotalPrice)),
        components: componentIds,
      },
      { new: true, runValidators: true }
    ).populate('components', 'name brand price ImageUrl specifications');

    return res.status(200).json({
      message: 'Build mis à jour avec succès',
      data: toJSON(updatedBuild),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'Un autre de vos builds porte déjà ce nom.' });
    }
    console.error(error);
    return res.status(500).json({ message: 'Erreur lors de la modification du build.' });
  }
};

// ─── DELETE /api/pcBuild/:id ──────────────────────────────────────────────────
export const deleteSavedBuild = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user._id;

    const build = await SavedBuild.findOneAndDelete({ _id: id, userId });
    if (!build) {
      return res
        .status(404)
        .json({ message: "Build non trouvé ou vous n'avez pas l'autorisation de le supprimer." });
    }

    return res.status(200).json({ message: 'Le build a été supprimé avec succès.' });
  } catch (error) {
    console.error('Erreur suppression:', error);
    return res.status(500).json({ message: 'Une erreur est survenue lors de la suppression.' });
  }
};
