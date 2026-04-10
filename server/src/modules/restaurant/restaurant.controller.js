const restaurantService = require('./restaurant.service');
const ApiResponse = require('../../shared/utils/ApiResponse');
const { uploadToCloudinary } = require('../../shared/middleware/upload');

// ─────────────────────────── Restaurant ───────────────────────────

const createRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.createRestaurant(req.user.id, req.body);
    ApiResponse.created(restaurant, 'Restaurant created successfully').send(res);
  } catch (error) {
    next(error);
  }
};

const getMyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.getRestaurantByOwner(req.user.id);
    ApiResponse.ok(restaurant).send(res);
  } catch (error) {
    next(error);
  }
};

const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.getRestaurantById(req.params.id);
    ApiResponse.ok(restaurant).send(res);
  } catch (error) {
    next(error);
  }
};

const updateRestaurant = async (req, res, next) => {
  try {
    const restaurant = await restaurantService.updateRestaurant(req.user.id, req.body);
    ApiResponse.ok(restaurant, 'Restaurant updated').send(res);
  } catch (error) {
    next(error);
  }
};

const deleteRestaurant = async (req, res, next) => {
  try {
    await restaurantService.deleteRestaurant(req.user.id);
    ApiResponse.ok(null, 'Restaurant deleted').send(res);
  } catch (error) {
    next(error);
  }
};

const getAllRestaurants = async (req, res, next) => {
  try {
    const result = await restaurantService.getAllRestaurants(req.query);
    ApiResponse.ok(result).send(res);
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────── Menu Items ───────────────────────────

const addMenuItem = async (req, res, next) => {
  try {
    // Handle image upload if present
    if (req.file) {
      req.body.image = await uploadToCloudinary(req.file);
    }
    const item = await restaurantService.addMenuItem(req.user.id, req.body);
    ApiResponse.created(item, 'Menu item added').send(res);
  } catch (error) {
    next(error);
  }
};

const getMenuItems = async (req, res, next) => {
  try {
    const items = await restaurantService.getMenuItems(req.params.id, req.query);
    ApiResponse.ok(items).send(res);
  } catch (error) {
    next(error);
  }
};

const getMyMenuItems = async (req, res, next) => {
  try {
    const items = await restaurantService.getAllMenuItemsForOwner(req.user.id);
    ApiResponse.ok(items).send(res);
  } catch (error) {
    next(error);
  }
};

const updateMenuItem = async (req, res, next) => {
  try {
    if (req.file) {
      req.body.image = await uploadToCloudinary(req.file);
    }
    const item = await restaurantService.updateMenuItem(req.user.id, req.params.itemId, req.body);
    ApiResponse.ok(item, 'Menu item updated').send(res);
  } catch (error) {
    next(error);
  }
};

const deleteMenuItem = async (req, res, next) => {
  try {
    await restaurantService.deleteMenuItem(req.user.id, req.params.itemId);
    ApiResponse.ok(null, 'Menu item deleted').send(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRestaurant,
  getMyRestaurant,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
  getAllRestaurants,
  addMenuItem,
  getMenuItems,
  getMyMenuItems,
  updateMenuItem,
  deleteMenuItem,
};
