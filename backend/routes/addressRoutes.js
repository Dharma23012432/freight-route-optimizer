const express = require('express');
const router = express.Router();
const addressController = require('../controllers/addressController');

router.get('/', addressController.getAllAddresses);
router.post('/', addressController.createAddress);
router.delete('/:id', addressController.deleteAddress);
router.delete('/', addressController.deleteAllAddresses);

module.exports = router;
