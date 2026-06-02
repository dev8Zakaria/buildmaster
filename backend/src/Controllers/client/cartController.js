import mongoose from 'mongoose';
import { Order, Component } from '../../Config/models.js';
import { toJSON } from '../../Config/helpers.js';

// ─── Helper : recalcul du total ───────────────────────────────────────────────
function recomputeTotal(items) {
  return items.reduce((sum, item) => {
    const unitPrice = parseFloat(item.unitPrice?.toString() || '0');
    return sum + unitPrice * item.quantity;
  }, 0);
}

// ─── Helper : populate items → component ─────────────────────────────────────
const populateCart = (query) =>
  query.populate({ path: 'items.componentId', model: 'Component' });

// ─── GET /api/cart ─────────────────────────────────────────────────────────────
export const getCart = async (req, res) => {
  try {
    const userId = req.user._id;

    const cart = await populateCart(Order.findOne({ userId, status: 'PENDING' }));

    if (!cart) return res.status(200).json({ items: [], totalAmount: 0 });

    return res.status(200).json(toJSON(cart));
  } catch (error) {
    console.error('GET CART ERROR:', error);
    return res.status(500).json({ msg: 'Erreur récupération panier' });
  }
};

// ─── POST /api/cart/add ────────────────────────────────────────────────────────
export const addToCart = async (req, res) => {
  try {
    const userId = req.user._id;
    const { componentId, quantity } = req.body;
    const qty = quantity ? Number(quantity) : 1;

    if (!componentId) return res.status(400).json({ msg: 'componentId est requis' });
    if (!Number.isInteger(qty) || qty <= 0)
      return res.status(400).json({ msg: 'quantity doit être un entier positif' });

    const comp = await Component.findOne({ _id: componentId, isActive: true }).select('price stock');
    if (!comp) return res.status(400).json({ msg: 'Composant introuvable ou inactif' });
    if (comp.stock < qty) return res.status(400).json({ msg: 'Stock insuffisant' });

    // Trouver ou créer le panier (Order PENDING)
    let cart = await Order.findOne({ userId, status: 'PENDING' });
    if (!cart) {
      cart = await Order.create({ userId, status: 'PENDING', totalAmount: 0, items: [] });
    }

    // Chercher si le composant est déjà dans le panier
    const existingItemIndex = cart.items.findIndex(
      (item) => item.componentId.toString() === componentId.toString()
    );

    if (existingItemIndex >= 0) {
      cart.items[existingItemIndex].quantity += qty;
    } else {
      cart.items.push({
        componentId: comp._id,
        quantity: qty,
        unitPrice: comp.price, // Prix figé
      });
    }

    cart.totalAmount = mongoose.Types.Decimal128.fromString(
      String(recomputeTotal(cart.items))
    );
    await cart.save();

    const fullCart = await populateCart(Order.findById(cart._id));
    return res.status(200).json(toJSON(fullCart));
  } catch (error) {
    console.error('ADD TO CART ERROR:', error);
    return res.status(500).json({ msg: 'Erreur ajout au panier' });
  }
};

// ─── POST /api/cart/buy-now ────────────────────────────────────────────────────
export const buyNow = async (req, res) => {
  try {
    const userId = req.user._id;
    const { componentId, quantity } = req.body;
    const qty = quantity ? Number(quantity) : 1;

    if (!componentId) return res.status(400).json({ msg: 'componentId est requis' });
    if (!Number.isInteger(qty) || qty <= 0)
      return res.status(400).json({ msg: 'quantity doit être un entier positif' });

    const comp = await Component.findOne({ _id: componentId, isActive: true }).select('price stock');
    if (!comp) return res.status(400).json({ msg: 'Composant introuvable ou inactif' });
    if (comp.stock < qty) return res.status(400).json({ msg: 'Stock insuffisant' });

    let cart = await Order.findOne({ userId, status: 'PENDING' });
    if (!cart) {
      cart = await Order.create({ userId, status: 'PENDING', totalAmount: 0, items: [] });
    }

    const existingItemIndex = cart.items.findIndex(
      (item) => item.componentId.toString() === componentId.toString()
    );

    if (existingItemIndex >= 0) {
      cart.items[existingItemIndex].quantity += qty;
    } else {
      cart.items.push({ componentId: comp._id, quantity: qty, unitPrice: comp.price });
    }

    cart.totalAmount = mongoose.Types.Decimal128.fromString(
      String(recomputeTotal(cart.items))
    );
    await cart.save();

    return res.status(200).json({
      msg: 'Article ajouté, redirection vers le checkout',
      goCheckout: true,
      cartId: cart._id,
    });
  } catch (error) {
    console.error('BUY NOW ERROR:', error);
    return res.status(500).json({ msg: 'Erreur buy now' });
  }
};

// ─── POST /api/cart/checkout ───────────────────────────────────────────────────
export const checkout = async (req, res) => {
  try {
    const userId = req.user._id;

    const cart = await Order.findOne({ userId, status: 'PENDING' }).populate(
      'items.componentId'
    );

    if (!cart) return res.status(400).json({ msg: 'Aucun panier actif' });
    if (!cart.items.length) return res.status(400).json({ msg: 'Le panier est vide' });

    // Vérifier le stock pour chaque article
    for (const item of cart.items) {
      const comp = item.componentId;
      if (!comp || !comp.isActive) {
        return res.status(400).json({ msg: `Composant inactif ou introuvable` });
      }
      if (comp.stock < item.quantity) {
        return res.status(400).json({ msg: `Stock insuffisant pour ${comp.name}` });
      }
    }

    // Décrémenter le stock
    for (const item of cart.items) {
      await Component.findByIdAndUpdate(item.componentId._id, {
        $inc: { stock: -item.quantity },
      });
    }

    // Recalcul final et passage en PAID
    cart.totalAmount = mongoose.Types.Decimal128.fromString(
      String(recomputeTotal(cart.items))
    );
    cart.status = 'PAID';
    await cart.save();

    const paidOrder = await populateCart(Order.findById(cart._id));
    return res.status(200).json(toJSON(paidOrder));
  } catch (error) {
    console.error('CHECKOUT ERROR:', error);
    return res.status(500).json({ msg: 'Erreur checkout' });
  }
};

// ─── PATCH /api/cart/item/:itemId ─────────────────────────────────────────────
export const updateCartItemQty = async (req, res) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;
    const qty = Number(req.body.quantity);

    if (!Number.isInteger(qty) || qty <= 0)
      return res.status(400).json({ msg: 'quantity doit être > 0' });

    const cart = await Order.findOne({ userId, status: 'PENDING' }).populate(
      'items.componentId'
    );
    if (!cart) return res.status(400).json({ msg: 'Aucun panier actif' });

    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ msg: 'Article introuvable dans le panier' });

    // Vérification stock
    if (item.componentId.stock < qty) {
      return res.status(400).json({ msg: 'Stock insuffisant' });
    }

    item.quantity = qty;
    cart.totalAmount = mongoose.Types.Decimal128.fromString(
      String(recomputeTotal(cart.items))
    );
    await cart.save();

    const updatedCart = await populateCart(Order.findById(cart._id));
    return res.status(200).json(toJSON(updatedCart));
  } catch (error) {
    console.error('UPDATE CART ITEM ERROR:', error);
    return res.status(500).json({ msg: "Erreur mise à jour de l'article" });
  }
};

// ─── DELETE /api/cart/item/:itemId ────────────────────────────────────────────
export const removeCartItem = async (req, res) => {
  try {
    const userId = req.user._id;
    const { itemId } = req.params;

    const cart = await Order.findOne({ userId, status: 'PENDING' });
    if (!cart) return res.status(400).json({ msg: 'Aucun panier actif' });

    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ msg: 'Article introuvable dans le panier' });

    item.deleteOne();
    cart.totalAmount = mongoose.Types.Decimal128.fromString(
      String(recomputeTotal(cart.items))
    );
    await cart.save();

    const updatedCart = await populateCart(Order.findById(cart._id));
    return res.status(200).json(toJSON(updatedCart));
  } catch (error) {
    console.error('REMOVE ITEM ERROR:', error);
    return res.status(500).json({ msg: "Erreur suppression de l'article" });
  }
};
