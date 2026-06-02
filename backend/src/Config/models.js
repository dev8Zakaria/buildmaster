import mongoose from 'mongoose';

// ─── USER ─────────────────────────────────────────────────────────────────────
const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true },
    lastName:  { type: String, required: true },
    email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:  { type: String, required: true },
    role:      { type: String, enum: ['Admin', 'Customer'], default: 'Customer' },
  },
  { timestamps: true }
);

// ─── CATEGORY ─────────────────────────────────────────────────────────────────
const categorySchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: null },
  },
  { timestamps: true }
);

// ─── COMPONENT ────────────────────────────────────────────────────────────────
const componentSchema = new mongoose.Schema(
  {
    name:           { type: String, required: true },
    brand:          { type: String, required: true },
    price:          { type: mongoose.Decimal128, required: true },
    stock:          { type: Number, default: 0 },
    ImageUrl:       { type: String, default: null },
    isActive:       { type: Boolean, default: true },
    specifications: { type: mongoose.Schema.Types.Mixed, default: {} },
    // Vecteur pour la recherche sémantique (stocké comme tableau de nombres)
    embedding:      { type: [Number], default: null },
    // Référence vers Category
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
  },
  { timestamps: true }
);

// Index pour la recherche par catégorie
componentSchema.index({ categoryId: 1 });
componentSchema.index({ isActive: 1, stock: 1 });

// ─── ORDER ITEM (sous-document) ───────────────────────────────────────────────
const orderItemSchema = new mongoose.Schema(
  {
    componentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Component',
      required: true,
    },
    quantity:  { type: Number, required: true, default: 1 },
    unitPrice: { type: mongoose.Decimal128, required: true }, // Prix figé au moment de l'achat
  },
  { _id: true }
);

// ─── ORDER ────────────────────────────────────────────────────────────────────
const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status:      { type: String, enum: ['PENDING', 'PAID'], default: 'PENDING' },
    totalAmount: { type: mongoose.Decimal128, required: true, default: 0 },
    items:       [orderItemSchema],
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, status: 1 });

// ─── SAVED BUILD ──────────────────────────────────────────────────────────────
const savedBuildSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true },
    total_price: { type: mongoose.Decimal128, required: true },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    // Tableau d'IDs de composants (relation many-to-many simplifiée)
    components: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Component',
      },
    ],
  },
  { timestamps: true }
);

// Un utilisateur ne peut pas avoir deux builds avec le même nom
savedBuildSchema.index({ userId: 1, name: 1 }, { unique: true });

// ─── EXPORTS ──────────────────────────────────────────────────────────────────
export const User       = mongoose.model('User',       userSchema);
export const Category   = mongoose.model('Category',   categorySchema);
export const Component  = mongoose.model('Component',  componentSchema);
export const Order      = mongoose.model('Order',      orderSchema);
export const SavedBuild = mongoose.model('SavedBuild', savedBuildSchema);
