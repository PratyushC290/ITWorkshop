const router = require('express').Router();
const ctrl = require('./rider.controller');
const authenticate = require('../../shared/middleware/authenticate');
const authorize = require('../../shared/middleware/authorize');
const { validate } = require('../auth/auth.validation');
const { createRiderProfileSchema, updateLocationSchema, updateAvailabilitySchema } = require('./rider.validation');

// All routes require rider role
router.use(authenticate, authorize('rider'));

// Profile
router.post('/profile', validate(createRiderProfileSchema), ctrl.createProfile);
router.get('/profile', ctrl.getProfile);

// Location & availability
router.patch('/location', validate(updateLocationSchema), ctrl.updateLocation);
router.patch('/availability', validate(updateAvailabilitySchema), ctrl.updateAvailability);

// Deliveries
router.get('/active-delivery', ctrl.getActiveDelivery);
router.post('/accept/:orderId', ctrl.acceptDelivery);
router.post('/complete/:orderId', ctrl.completeDelivery);
router.get('/orders', ctrl.getMyOrders);

// Earnings
router.get('/earnings', ctrl.getEarnings);

module.exports = router;
