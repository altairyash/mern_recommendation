const mongoose = require('mongoose');
const uvgSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  sumVec: { type: [Number], required: true },
  totalWeight: { type: Number, required: true, default: 0 },
  updatedAt: { type: Date, default: Date.now }
});
module.exports = mongoose.model('UVG', uvgSchema);
