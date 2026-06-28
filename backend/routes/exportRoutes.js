const express = require('express');
const router = express.Router();
const {
  exportCustomersExcel,
  exportProductsExcel,
  exportOrdersExcel,
  exportSummaryPdf,
} = require('../controllers/exportController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/customers/excel', exportCustomersExcel);
router.get('/products/excel', exportProductsExcel);
router.get('/orders/excel', exportOrdersExcel);
router.get('/summary/pdf', exportSummaryPdf);

module.exports = router;
