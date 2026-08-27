const mongoose = require('mongoose');

const addressSchema = new mongoose.Schema({
  name: { type: String, required: true },       // e.g. "Warehouse A" or "Customer 1"
  fullAddress: { type: String, required: true },
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
  isDepot: { type: Boolean, default: false },    // marks the starting point (warehouse)
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Address', addressSchema);
