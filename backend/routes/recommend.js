const express = require('express');
const router = express.Router();
const { getUserPoint, searchProducts } = require('../services/qdrant');
const Product = require('../models/Product');

router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const userPoint = await getUserPoint(userId);
    if (!userPoint || !userPoint.vector) return res.json({ ok: true, recs: [] });

    const uv = userPoint.vector;
    console.log('User vector length:', uv.length);
    const hits = await searchProducts(uv, 10);
    console.log('Qdrant hits:', hits);
    const ids = hits.map(h => (h.payload && h.payload.mongo_id) || h.id).filter(Boolean);
    const products = await Product.find({ _id: { $in: ids } }).lean();
    const map = {}; products.forEach(p => map[p._id.toString()] = p);

    const recs = hits.map(h => ({
      score: h.score,
      product: map[(h.payload && h.payload.mongo_id) || h.id]
    })).filter(r => r.product);

    res.json({ ok: true, recs });
  } catch (err) {
    console.error('recommend error', err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
