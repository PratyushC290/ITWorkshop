const router = require('express').Router();
const ctrl = require('./payment.controller');
const authenticate = require('../../shared/middleware/authenticate');
const authorize = require('../../shared/middleware/authorize');
const { validate } = require('../auth/auth.validation');
const { createPaymentOrderSchema, verifyPaymentSchema } = require('./payment.validation');

// Create a Razorpay order for payment
router.post(
  '/create-order',
  authenticate,
  authorize('customer'),
  validate(createPaymentOrderSchema),
  ctrl.createPaymentOrder
);

// Verify payment after Razorpay Checkout
router.post(
  '/verify',
  authenticate,
  authorize('customer'),
  validate(verifyPaymentSchema),
  ctrl.verifyPayment
);

// Get payment details for an order
router.get('/order/:orderId', authenticate, authorize('customer', 'restaurant', 'admin'), ctrl.getPaymentByOrder);

module.exports = router;
