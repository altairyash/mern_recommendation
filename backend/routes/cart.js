const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// get cart
router.get('/:userId', async (req, res) => {
  const cart = await Cart.findOne({ userId: req.params.userId });
  res.json({ ok: true, cart });
});

// add to cart
router.post('/add', async (req, res) => {
  try {
    const { userId, productId, qty = 1 } = req.body;
    const product = await Product.findById(productId);
    if (!product) return res.status(404).json({ ok: false, error: 'Product not found' });

    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = await Cart.create({ userId, items: [{ productId, qty, priceAtAdd: product.price }] });
    } else {
      const idx = cart.items.findIndex(i => i.productId.toString() === productId);
      if (idx === -1) cart.items.push({ productId, qty, priceAtAdd: product.price });
      else cart.items[idx].qty += qty;
      cart.updatedAt = new Date();
      await cart.save();
    }
    res.json({ ok: true, cart });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;
