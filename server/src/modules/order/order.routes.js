const router = require('express').Router();
const ctrl = require('./order.controller');
const authenticate = require('../../shared/middleware/authenticate');
const authorize = require('../../shared/middleware/authorize');
const { validate } = require('../auth/auth.validation');
const { placeOrderSchema, updateOrderStatusSchema } = require('./order.validation');

// Customer routes
router.post('/', authenticate, authorize('customer'), validate(placeOrderSchema), ctrl.placeOrder);
router.get('/my', authenticate, authorize('customer'), ctrl.getMyOrders);

// Restaurant routes
router.get('/restaurant', authenticate, authorize('restaurant'), ctrl.getRestaurantOrders);

// Shared (authenticated users can view their order details)
router.get('/:id', authenticate, ctrl.getOrderById);

// Status updates (restaurant, rider, admin)
router.patch(
  '/:id/status',
  authenticate,
  authorize('customer', 'restaurant', 'rider', 'admin'),
  validate(updateOrderStatusSchema),
  ctrl.updateOrderStatus
);

module.exports = router;
