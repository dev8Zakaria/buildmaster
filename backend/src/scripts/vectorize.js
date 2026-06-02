/**
 * Script de vectorisation : génère les embeddings pour tous les composants
 * qui n'en ont pas encore.
 *
 * Usage : node src/scripts/vectorize.js
 */
import dotenv from 'dotenv';
dotenv.config();

import connectDB from '../Config/db.js';
import { Component } from '../Config/models.js';
import { generateEmbedding } from '../Services/AIService.js';

await connectDB();

const components = await Component.find({ embedding: null })
  .populate('categoryId', 'name')
  .lean();

console.log(`🔍 ${components.length} composants à vectoriser...`);

let success = 0;
let failed = 0;

for (const comp of components) {
  try {
    const text = `Category: ${comp.categoryId?.name || 'Unknown'}, Product: ${comp.name}, Brand: ${comp.brand}, Specs: ${JSON.stringify(comp.specifications)}`;
    const vector = await generateEmbedding(text);
    await Component.findByIdAndUpdate(comp._id, { embedding: vector });
    console.log(`  ✅ ${comp.name}`);
    success++;
  } catch (err) {
    console.error(`  ❌ ${comp.name}: ${err.message}`);
    failed++;
  }
}

console.log(`\n✅ Vectorisation terminée: ${success} succès, ${failed} échecs`);
process.exit(0);
