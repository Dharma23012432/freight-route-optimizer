const Address = require('../models/Address');

// GET all addresses
exports.getAllAddresses = async (req, res) => {
  try {
    const addresses = await Address.find().sort({ createdAt: 1 });
    res.json(addresses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST create new address
exports.createAddress = async (req, res) => {
  try {
    const { name, fullAddress, lat, lng, isDepot } = req.body;
    if (!name || !fullAddress || lat == null || lng == null) {
      return res.status(400).json({ error: 'name, fullAddress, lat, lng are required' });
    }
    const address = new Address({ name, fullAddress, lat, lng, isDepot });
    await address.save();
    res.status(201).json(address);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE an address
exports.deleteAddress = async (req, res) => {
  try {
    const deleted = await Address.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Address not found' });
    res.json({ message: 'Deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// DELETE all addresses (helper for demo reset)
exports.deleteAllAddresses = async (req, res) => {
  try {
    await Address.deleteMany({});
    res.json({ message: 'All addresses cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
