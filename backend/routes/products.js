const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const { getEmbedding } = require('../services/embeddings');
const { upsertProductVector } = require('../services/qdrant');

// create product
router.post('/', async (req, res) => {
  try {
    const { name, image_url, short_description, price, category } = req.body;
    const p = await Product.create({ name, image_url, short_description, price, category });
    const text = `${name}. ${short_description || ''}`;
    const vector = await getEmbedding(text);
    await upsertProductVector(p._id.toString(), vector, { productId: p._id.toString(), name, category });
    p.qdrantId = p._id.toString();
    await p.save();
    res.json({ ok: true, product: p });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// list or search
router.get('/', async (req, res) => {
  try {
    const q = req.query.q || '';
    const filter = q ? { $text: { $search: q } } : {};
    const products = await Product.find(filter).limit(100);
    res.json(products);
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
