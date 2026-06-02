/**
 * Convertit les champs Decimal128 de Mongoose en Number pour la sérialisation JSON.
 * Mongoose ne sérialise pas automatiquement Decimal128 → utilise { $numberDecimal: "..." }
 * Cette fonction normalise un document ou un tableau de documents.
 */
export const toJSON = (doc) => {
  if (!doc) return doc;

  // Si c'est un tableau
  if (Array.isArray(doc)) return doc.map(toJSON);

  // Si c'est un document Mongoose, convertir en objet JS plain
  const obj = doc.toObject ? doc.toObject({ virtuals: false }) : { ...doc };

  for (const key of Object.keys(obj)) {
    const val = obj[key];

    if (val && val.constructor && val.constructor.name === 'Decimal128') {
      obj[key] = parseFloat(val.toString());
    } else if (Array.isArray(val)) {
      obj[key] = val.map((item) =>
        item && item.constructor && item.constructor.name === 'Decimal128'
          ? parseFloat(item.toString())
          : typeof item === 'object' && item !== null && !Array.isArray(item)
          ? toJSON(item)
          : item
      );
    } else if (typeof val === 'object' && val !== null) {
      obj[key] = toJSON(val);
    }
  }

  return obj;
};

/**
 * Convertit un nombre en Mongoose Decimal128
 */
export const toDecimal = (value) => {
  return mongoose.Types.Decimal128.fromString(String(parseFloat(value) || 0));
};

import mongoose from 'mongoose';
