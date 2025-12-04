const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { getEmbedding } = require('../services/embeddings');
const { client } = require('../services/qdrant');
const { type } = require('os');
const COLLECTION = String(process.env.QDRANT_USER_COLLECTION);
const UVG_COLLECTION = String(process.env.QDRANT_UVG_COLLECTION);
// filepath: /Users/yash/Personal Projects/mern_recommendation/backend/routes/interactions.js
console.log(`[INTERACT] Using Qdrant collection: ${COLLECTION}`);
console.log(typeof COLLECTION);
const { v4: uuidv4 } = require("uuid");

// ------------------------------
// weights for different types
// ------------------------------
const WEIGHTS = { search: 1, view: 2, cart: 3, purchase: 4 };

// ------------------------------
// Helpers for Qdrant
// ------------------------------
async function getUserPoint(userId) {
  if (!UVG_COLLECTION) throw new Error("UVG_COLLECTION is not defined");
  try {
    const res = await client.scroll(UVG_COLLECTION, {
     "filter": {
    "must": [
      {
        "key": "name",
        "match": {
          "value": userId
        }
      }
    ]
  },
  "limit": 2,
  "with_vector": true
    });

    console.log("scroll result:", res);
    return res.points[0] || null; // returns { id, vector, payload }
  } catch (err) {
    console.warn("getUserPoint error", err.message);
    return null;
  }
}




async function upsertUserVector(userId, vector, totalWeight, qdrantId=uuidv4(),id) {
  if (!UVG_COLLECTION) throw new Error('UVG_COLLECTION is not defined');
  // Upsert the user vector into the UVG collection
  await client.upsert(UVG_COLLECTION, {
    points: [
      
      {
        id: id || qdrantId,
        vector,     // embedding vector
        payload: { name:userId, totalWeight } // custom payload
      }
    ]
  });

  console.log(`[INTERACT] Upserted user vector for userId=${userId}`);
}

// ------------------------------
// Route
// ------------------------------
router.post('/', async (req, res) => {
  try {
    const { userId, type, productId, searchQuery } = req.body;
    console.log(`[INTERACT] userId=${userId}, type=${type}, productId=${productId}, searchQuery=${searchQuery}`);

    if (!userId || !type) {
      console.warn('[INTERACT] Missing userId or type');
      return res.status(400).json({ ok: false, error: 'userId and type required' });
    }

    const weight = WEIGHTS[type];
    if (!weight) {
      console.warn(`[INTERACT] Invalid interaction type: ${type}`);
      return res.status(400).json({ ok: false, error: 'Invalid interaction type' });
    }

    let incomingVec;

    if (type === 'search') {
      if (!searchQuery) {
        console.warn('[INTERACT] Missing searchQuery for search');
        return res.status(400).json({ ok: false, error: 'searchQuery required for search' });
      }
      incomingVec = await getEmbedding(searchQuery);
      console.log(`[INTERACT] Got embedding for searchQuery`);
    } else {
      if (!productId) {
        console.warn('[INTERACT] Missing productId for non-search');
        return res.status(400).json({ ok: false, error: 'productId required' });
      }
      const product = await Product.findById(productId);
      if (!product) {
        console.warn(`[INTERACT] Product not found: ${productId}`);
        return res.status(404).json({ ok: false, error: 'product not found' });
      }
      incomingVec = await getEmbedding(`${product.name}. ${product.short_description || ''}`);
      console.log(`[INTERACT] Got embedding for product: ${product.name}`);
    }

    // fetch existing user vector
    const existing = await getUserPoint(userId);
    console.log(existing);

    let newAvg, newTotalWeight;
    console.log('[INTERACT] Existing user point:', existing);
    if (!existing || !existing.vector) {
      newAvg = incomingVec;
      newTotalWeight = weight;
      console.log('[INTERACT] First interaction for user, initializing vector.');
    } else {
      const oldAvg = existing.vector;
      const oldWeight = existing.payload?.totalWeight || 0;

      const oldSum = oldAvg.map(v => v * oldWeight);
      const newSum = oldSum.map((s, i) => s + incomingVec[i] * weight);

      newTotalWeight = oldWeight + weight;
      newAvg = newSum.map(v => v / newTotalWeight);
      console.log(`[INTERACT] Updated user vector. OldWeight=${oldWeight}, NewWeight=${newTotalWeight}`);
    }

    console.log(`[INTERACT] Usperting user vector for userId=${userId}`);
    await upsertUserVector(userId, newAvg, newTotalWeight,existing?.id);

    res.json({ ok: true, totalWeight: newTotalWeight });
  } catch (err) {
    console.error('[INTERACT] Error:', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
