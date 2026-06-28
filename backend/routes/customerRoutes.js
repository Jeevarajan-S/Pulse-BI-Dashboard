const express = require('express');
const { body } = require('express-validator');
const router = express.Router();
const {
  getCustomers,
  getCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  getFilterOptions,
} = require('../controllers/customerController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');

router.use(protect);

router.get('/filters/options', getFilterOptions);

router.get('/', getCustomers);

router.get('/:id', getCustomerById);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email format'),
  ],
  validate,
  createCustomer
);

router.put(
  '/:id',
  [body('email').optional({ checkFalsy: true }).isEmail().withMessage('Invalid email format')],
  validate,
  updateCustomer
);

router.delete('/:id', authorize('admin'), deleteCustomer);

module.exports = router;
