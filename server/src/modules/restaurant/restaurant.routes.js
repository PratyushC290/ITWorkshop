const router = require('express').Router();
const ctrl = require('./restaurant.controller');
const authenticate = require('../../shared/middleware/authenticate');
const authorize = require('../../shared/middleware/authorize');
const { upload } = require('../../shared/middleware/upload');
const { validate } = require('../auth/auth.validation');
const { createRestaurantSchema, updateRestaurantSchema, menuItemSchema, updateMenuItemSchema } = require('./restaurant.validation');

// ─────────────────── Public Routes (Static) ───────────────────
router.get('/', ctrl.getAllRestaurants);

// ─────────────────── Restaurant Owner Routes ───────────────────
router.post(
  '/',
  authenticate,
  authorize('restaurant'),
  validate(createRestaurantSchema),
  ctrl.createRestaurant
);

router.get(
  '/me/profile',
  authenticate,
  authorize('restaurant'),
  ctrl.getMyRestaurant
);

router.put(
  '/me/profile',
  authenticate,
  authorize('restaurant'),
  validate(updateRestaurantSchema),
  ctrl.updateRestaurant
);

router.delete(
  '/me/profile',
  authenticate,
  authorize('restaurant'),
  ctrl.deleteRestaurant
);

// ─────────────────── Menu Management (Owner) ───────────────────
router.get(
  '/me/menu',
  authenticate,
  authorize('restaurant'),
  ctrl.getMyMenuItems
);

router.post(
  '/me/menu',
  authenticate,
  authorize('restaurant'),
  upload.single('image'),
  validate(menuItemSchema),
  ctrl.addMenuItem
);

router.put(
  '/me/menu/:itemId',
  authenticate,
  authorize('restaurant'),
  upload.single('image'),
  validate(updateMenuItemSchema),
  ctrl.updateMenuItem
);

router.delete(
  '/me/menu/:itemId',
  authenticate,
  authorize('restaurant'),
  ctrl.deleteMenuItem
);

// ─────────────────── Public Routes (Wildcard) ───────────────────
// These must be at the bottom so /:id doesn't swallow /me
router.get('/:id', ctrl.getRestaurantById);
router.get('/:id/menu', ctrl.getMenuItems);

module.exports = router;
