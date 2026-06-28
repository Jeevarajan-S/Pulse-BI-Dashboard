const express = require('express');
const router = express.Router();
const { importCustomers, importProducts } = require('../controllers/importController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/upload');

router.use(protect, authorize('admin'));

router.post('/customers', upload.single('file'), importCustomers);
router.post('/products', upload.single('file'), importProducts);

module.exports = router;
