const express = require('express');
const router = express.Router();
const {
  getKpis,
  getSalesTrend,
  getMonthlyReport,
  getCustomerAnalytics,
  getRegionBreakdown,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/kpis', getKpis);
router.get('/sales-trend', getSalesTrend);
router.get('/monthly-report', getMonthlyReport);
router.get('/customer-analytics', getCustomerAnalytics);
router.get('/region-breakdown', getRegionBreakdown);

module.exports = router;
