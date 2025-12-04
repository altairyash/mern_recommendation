const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  image_url: String,
  short_description: String,
  price: Number,
  category: String,
  qdrantId: String,
  createdAt: { type: Date, default: Date.now }
});

productSchema.index({ name: 'text', short_description: 'text' });

module.exports = mongoose.model('Product', productSchema);
