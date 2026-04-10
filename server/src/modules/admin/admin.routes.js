const router = require('express').Router();
const ctrl = require('./admin.controller');
const authenticate = require('../../shared/middleware/authenticate');
const authorize = require('../../shared/middleware/authorize');
const { validate } = require('../auth/auth.validation');
const { verifyEntitySchema } = require('./admin.validation');

// All admin routes require admin role
router.use(authenticate, authorize('admin'));

// Dashboard
router.get('/dashboard', ctrl.getDashboardStats);

// Verification
router.get('/verify/restaurants', ctrl.getPendingRestaurants);
router.get('/verify/riders', ctrl.getPendingRiders);
router.patch('/verify/restaurant/:id', validate(verifyEntitySchema), ctrl.verifyRestaurant);
router.patch('/verify/rider/:id', validate(verifyEntitySchema), ctrl.verifyRider);
router.put('/restaurants/:id/verify', validate(verifyEntitySchema), ctrl.verifyRestaurant);
router.patch('/restaurants/:id/verify', validate(verifyEntitySchema), ctrl.verifyRestaurant);
router.put('/riders/:id/verify', validate(verifyEntitySchema), ctrl.verifyRider);
router.patch('/riders/:id/verify', validate(verifyEntitySchema), ctrl.verifyRider);

// User management
router.get('/users', ctrl.getAllUsers);
router.patch('/users/:id/toggle-status', ctrl.toggleUserStatus);

// Order management
router.get('/orders', ctrl.getAllOrders);

module.exports = router;
