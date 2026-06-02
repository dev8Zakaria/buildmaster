/**
 * Seed MongoDB — insère les catégories et composants de base
 * Usage : node src/scripts/seed.js
 */
import dotenv from 'dotenv';
dotenv.config();

import connectDB from '../Config/db.js';
import { Category, Component, User } from '../Config/models.js';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

await connectDB();

console.log('🌱 Seeding MongoDB...');

// ─── Nettoyage ─────────────────────────────────────────────────────────────────
await Component.deleteMany({});
await Category.deleteMany({});
await User.deleteMany({});
console.log('🗑️  Collections vidées');

// ─── Catégories ───────────────────────────────────────────────────────────────
const categoryNames = [
  { name: 'Processeurs',       description: 'CPUs Intel et AMD' },
  { name: 'Cartes mères',      description: 'Motherboards ATX, mATX, ITX' },
  { name: 'Mémoire RAM',       description: 'DDR4 et DDR5' },
  { name: 'Cartes graphiques', description: 'GPUs NVIDIA et AMD' },
  { name: 'Stockage',          description: 'SSD NVMe, SATA et HDD' },
  { name: 'Alimentation',      description: 'PSUs certifiés 80+ Bronze à Platinum' },
  { name: 'Boîtiers',          description: 'Cases ATX, mATX, ITX' },
];

const categories = await Category.insertMany(categoryNames);
const catMap = Object.fromEntries(categories.map((c) => [c.name, c._id]));
console.log(`✅ ${categories.length} catégories créées`);

// ─── Utilisateurs ─────────────────────────────────────────────────────────────
await User.create([
  {
    firstName: 'Admin',
    lastName: 'BuildMaster',
    email: 'admin@buildmaster.com',
    password: await bcrypt.hash('admin1234', 10),
    role: 'Admin',
  },
  {
    firstName: 'Jean',
    lastName: 'Dupont',
    email: 'client@buildmaster.com',
    password: await bcrypt.hash('client1234', 10),
    role: 'Customer',
  },
]);
console.log('✅ 2 utilisateurs créés (admin + client)');

// ─── Composants ───────────────────────────────────────────────────────────────
const toD = (v) => mongoose.Types.Decimal128.fromString(String(v));

const components = [
  // Processeurs
  { name: 'Ryzen 5 5600X', brand: 'AMD', price: toD(229.99), stock: 15, categoryId: catMap['Processeurs'], specifications: { socket: 'AM4', cores: 6, tdp: 65, boost: '4.6GHz' } },
  { name: 'Core i5-13600K', brand: 'Intel', price: toD(319.99), stock: 10, categoryId: catMap['Processeurs'], specifications: { socket: 'LGA1700', cores: 14, tdp: 125, boost: '5.1GHz' } },
  { name: 'Ryzen 9 7900X', brand: 'AMD', price: toD(449.99), stock: 8, categoryId: catMap['Processeurs'], specifications: { socket: 'AM5', cores: 12, tdp: 170, boost: '5.6GHz' } },

  // Cartes mères
  { name: 'B550 AORUS Elite', brand: 'Gigabyte', price: toD(179.99), stock: 12, categoryId: catMap['Cartes mères'], specifications: { socket: 'AM4', formFactor: 'ATX', memoryType: 'DDR4', memorySlots: 4 } },
  { name: 'Z790 AORUS Master', brand: 'Gigabyte', price: toD(499.99), stock: 6, categoryId: catMap['Cartes mères'], specifications: { socket: 'LGA1700', formFactor: 'ATX', memoryType: 'DDR5', memorySlots: 4 } },
  { name: 'X670E Steel Legend', brand: 'ASRock', price: toD(349.99), stock: 9, categoryId: catMap['Cartes mères'], specifications: { socket: 'AM5', formFactor: 'ATX', memoryType: 'DDR5', memorySlots: 4 } },

  // RAM
  { name: 'Vengeance RGB 32GB', brand: 'Corsair', price: toD(89.99), stock: 20, categoryId: catMap['Mémoire RAM'], specifications: { type: 'DDR4', speed: '3600MHz', capacity: '32GB', cas: 'CL18' } },
  { name: 'Trident Z5 32GB', brand: 'G.Skill', price: toD(119.99), stock: 15, categoryId: catMap['Mémoire RAM'], specifications: { type: 'DDR5', speed: '6000MHz', capacity: '32GB', cas: 'CL36' } },

  // Cartes graphiques
  { name: 'RTX 4070', brand: 'NVIDIA', price: toD(599.99), stock: 7, categoryId: catMap['Cartes graphiques'], specifications: { vram: '12GB', tdp: 200, length: 300, bus: 'PCIe 4.0' } },
  { name: 'RX 7800 XT', brand: 'AMD', price: toD(499.99), stock: 10, categoryId: catMap['Cartes graphiques'], specifications: { vram: '16GB', tdp: 263, length: 280, bus: 'PCIe 4.0' } },
  { name: 'RTX 4090', brand: 'NVIDIA', price: toD(1599.99), stock: 3, categoryId: catMap['Cartes graphiques'], specifications: { vram: '24GB', tdp: 450, length: 360, bus: 'PCIe 4.0' } },

  // Stockage
  { name: 'SN850X 1TB', brand: 'WD Black', price: toD(109.99), stock: 25, categoryId: catMap['Stockage'], specifications: { type: 'NVMe SSD', interface: 'PCIe 4.0', read: '7300MB/s', capacity: '1TB' } },
  { name: '990 Pro 2TB', brand: 'Samsung', price: toD(179.99), stock: 18, categoryId: catMap['Stockage'], specifications: { type: 'NVMe SSD', interface: 'PCIe 4.0', read: '7450MB/s', capacity: '2TB' } },

  // Alimentation
  { name: 'RM850x', brand: 'Corsair', price: toD(139.99), stock: 14, categoryId: catMap['Alimentation'], specifications: { wattage: 850, efficiency: '80+ Gold', modular: 'Full', fanless: false } },
  { name: 'Supernova 1000 G7', brand: 'EVGA', price: toD(189.99), stock: 8, categoryId: catMap['Alimentation'], specifications: { wattage: 1000, efficiency: '80+ Gold', modular: 'Full', fanless: false } },
  { name: 'Toughpower GF3 750W', brand: 'Thermaltake', price: toD(99.99), stock: 20, categoryId: catMap['Alimentation'], specifications: { wattage: 750, efficiency: '80+ Gold', modular: 'Full', fanless: false } },

  // Boîtiers
  { name: '4000D Airflow', brand: 'Corsair', price: toD(104.99), stock: 11, categoryId: catMap['Boîtiers'], specifications: { formFactor: 'ATX', motherboardSupport: 'ATX', maxGPULength: 360, color: 'Black' } },
  { name: 'H7 Flow', brand: 'NZXT', price: toD(119.99), stock: 9, categoryId: catMap['Boîtiers'], specifications: { formFactor: 'ATX', motherboardSupport: 'ATX', maxGPULength: 400, color: 'Black' } },
];

await Component.insertMany(components);
console.log(`✅ ${components.length} composants créés`);

console.log('\n🎉 Seed terminé !');
console.log('   Admin : admin@buildmaster.com / admin1234');
console.log('   Client: client@buildmaster.com / client1234');
process.exit(0);
