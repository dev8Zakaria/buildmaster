import { generateText, generateEmbedding } from '../../Services/AIService.js';
import { Component } from '../../Config/models.js';

export const handleChatMessage = async (req, res) => {
  try {
    const { message } = req.body;

    const isProductQuery = message
      .toLowerCase()
      .match(/(recommend|suggest|advice|build|pc|choose|which|best|storage|gpu|cpu|parts|stock)/);

    if (isProductQuery) {
      return await handleRecommendation(message, res);
    }

    const response = await generateText(message);
    return res.json({ response });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ response: 'Erreur serveur.' });
  }
};

async function handleRecommendation(query, res) {
  try {
    const queryVector = await generateEmbedding(query);

    // Récupérer tous les composants avec un embedding (MongoDB ne supporte pas
    // la recherche vectorielle native sans Atlas Vector Search).
    // On effectue une recherche par similarité cosinus en JavaScript.
    const components = await Component.find({ embedding: { $ne: null }, isActive: true })
      .populate('categoryId', 'name')
      .lean();

    if (!components.length) {
      return res.json({
        response: "Je n'ai trouvé aucun produit vectorisé en stock.",
      });
    }

    // ── Calcul de la similarité cosinus ──────────────────────────────────────
    const cosineSimilarity = (a, b) => {
      if (!a || !b || a.length !== b.length) return 0;
      let dot = 0, normA = 0, normB = 0;
      for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
      }
      return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
    };

    // Score chaque composant
    const scored = components.map((comp) => ({
      ...comp,
      _score: cosineSimilarity(queryVector, comp.embedding),
    }));

    // Tri par score décroissant
    scored.sort((a, b) => b._score - a._score);

    // Garder au max 3 par catégorie, 17 au total (même logique que l'original)
    const perCat = {};
    const topProducts = [];
    for (const comp of scored) {
      const catName = comp.categoryId?.name || 'Inconnu';
      perCat[catName] = (perCat[catName] || 0);
      if (perCat[catName] < 3) {
        topProducts.push(comp);
        perCat[catName]++;
      }
      if (topProducts.length >= 17) break;
    }

    const context = topProducts
      .map((p) => {
        const specs = p.specifications
          ? Object.entries(p.specifications)
              .map(([k, v]) => `${k}: ${v}`)
              .join(', ')
          : 'No specs';
        const price = parseFloat(p.price?.toString() || '0');
        return `- [${p.categoryId?.name || '?'}] ${p.brand} ${p.name} ($${price}) | ${specs}`;
      })
      .join('\n');

    const prompt = `
You are a specialized PC Hardware Expert for the "Build Master" store.
Your task is to provide expert advice using ONLY the real-time stock listed below.

STOCK CONTEXT:
${context}

USER QUESTION: ${query}

INSTRUCTIONS:
1. Be technically precise. I have provided a balanced selection of parts (up to 3 per category).
2. If building a full PC, ensure you pick one from each necessary category found in the stock.
3. If you don't find a specific category (like Cooling), clearly state that we are currently out of stock for that specific part.
4. Explain your choices based on the specifications (e.g., speed, wattage).
5. Keep the answer professional and in English.
    `;

    const aiResponse = await generateText(prompt);
    return res.json({ response: aiResponse });
  } catch (err) {
    console.error('RAG Error:', err.message);
    return res.json({
      response:
        "I'm having trouble retrieving recommendations at the moment, but I can help with general hardware questions!",
    });
  }
}
