const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const { getOrders, getOrderById, createOrder, updateOrder, deleteOrder } = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

router.use(protect);

router.get('/', getOrders);
router.get('/:id', getOrderById);

router.post(
  '/',
  [
    body('customer_id').isInt().withMessage('customer_id is required'),
    body('items').isArray({ min: 1 }).withMessage('At least one order item is required'),
  ],
  validate,
  createOrder
);

router.put('/:id', updateOrder);

router.delete('/:id', authorize('admin'), deleteOrder);

module.exports = router;
