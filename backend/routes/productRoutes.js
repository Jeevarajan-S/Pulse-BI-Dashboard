const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  getProductAnalytics,
  getCategories,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

router.use(protect);

router.get('/analytics/summary', getProductAnalytics);
router.get('/meta/categories', getCategories);

router.get('/', getProducts);
router.get('/:id', getProductById);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('category').trim().notEmpty().withMessage('Category is required'),
    body('price').isFloat({ min: 0 }).withMessage('Price must be a non-negative number'),
  ],
  validate,
  createProduct
);

router.put('/:id', updateProduct);

router.delete('/:id', authorize('admin'), deleteProduct);

module.exports = router;
