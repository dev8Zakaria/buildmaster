import mongoose from 'mongoose';
import { SavedBuild, Order } from '../../Config/models.js';
import { toJSON } from '../../Config/helpers.js';

// ─── POST /api/cart/transfer-build/:buildId ────────────────────────────────────
export const transferBuildToOrder = async (req, res) => {
  try {
    const { buildId } = req.params;
    const userId = req.user._id;

    // 1. Récupérer le build avec tous ses composants
    const build = await SavedBuild.findOne({ _id: buildId, userId }).populate('components');

    if (!build) {
      return res.status(404).json({ message: 'Build non trouvé.' });
    }

    // 2. Créer une nouvelle commande PENDING avec les composants du build
    const newOrder = await Order.create({
      userId,
      status: 'PENDING',
      totalAmount: build.total_price,
      items: build.components.map((comp) => ({
        componentId: comp._id,
        quantity: 1,
        unitPrice: comp.price,
      })),
    });

    return res.status(201).json({
      message: 'Composants transférés au panier avec succès',
      orderId: newOrder._id,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Erreur lors du transfert vers le panier.' });
  }
};
