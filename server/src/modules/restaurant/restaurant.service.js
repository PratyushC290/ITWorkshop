const Restaurant = require('./restaurant.model');
const MenuItem = require('./menu.model');
const ApiError = require('../../shared/utils/ApiError');
const logger = require('../../shared/utils/logger');

// ─────────────────────────────────────────────
// RESTAURANT CRUD
// ─────────────────────────────────────────────

const createRestaurant = async (ownerId, data) => {
  const existing = await Restaurant.findOne({ owner: ownerId });
  if (existing) {
    throw ApiError.conflict('You already have a registered restaurant');
  }

  const restaurant = await Restaurant.create({ ...data, owner: ownerId });
  logger.info(`Restaurant created: ${restaurant.name} by owner ${ownerId}`);
  return restaurant;
};

const getRestaurantByOwner = async (ownerId) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId }).populate('owner', 'name email phone');
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return restaurant;
};

const getRestaurantById = async (id) => {
  const restaurant = await Restaurant.findOne({
    _id: id,
    isActive: true,
    verificationStatus: 'approved',
  }).populate('owner', 'name email phone');
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return restaurant;
};

const updateRestaurant = async (ownerId, updates) => {
  const restaurant = await Restaurant.findOneAndUpdate(
    { owner: ownerId },
    updates,
    { new: true, runValidators: true }
  );
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return restaurant;
};

const deleteRestaurant = async (ownerId) => {
  const restaurant = await Restaurant.findOneAndDelete({ owner: ownerId });
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  // Also delete all menu items
  await MenuItem.deleteMany({ restaurant: restaurant._id });
  logger.info(`Restaurant deleted: ${restaurant.name}`);
  return restaurant;
};

// ─────────────────────────────────────────────
// PUBLIC — Browse Restaurants
// ─────────────────────────────────────────────

const getAllRestaurants = async (query = {}) => {
  const {
    page = 1,
    limit = 12,
    search,
    cuisine,
    sortBy = 'rating.average',
    sortOrder = 'desc',
    lat,
    lng,
    radius = 10, // km
  } = query;

  const filter = {
    isActive: true,
    verificationStatus: 'approved',
  };

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { cuisine: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  if (cuisine) {
    filter.cuisine = { $in: cuisine.split(',').map((c) => c.trim()) };
  }

  // Geospatial query — find restaurants near coordinates
  if (lat && lng) {
    filter.location = {
      $near: {
        $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
        $maxDistance: radius * 1000, // Convert km to meters
      },
    };
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const sort = { [sortBy]: sortOrder === 'desc' ? -1 : 1 };

  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter).sort(sort).skip(skip).limit(parseInt(limit)),
    Restaurant.countDocuments(filter),
  ]);

  return {
    restaurants,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    },
  };
};

// ─────────────────────────────────────────────
// MENU ITEM CRUD
// ─────────────────────────────────────────────

const addMenuItem = async (ownerId, itemData) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId });
  if (!restaurant) throw ApiError.notFound('Restaurant not found');

  const item = await MenuItem.create({ ...itemData, restaurant: restaurant._id });
  logger.info(`Menu item added: ${item.name} to ${restaurant.name}`);
  return item;
};

const getMenuItems = async (restaurantId, query = {}) => {
  const { category, vegOnly } = query;
  const restaurant = await Restaurant.findOne({
    _id: restaurantId,
    isActive: true,
    verificationStatus: 'approved',
  }).select('_id');

  if (!restaurant) {
    throw ApiError.notFound('Restaurant not found');
  }

  const filter = { restaurant: restaurantId, isAvailable: true };

  if (category) filter.category = category;
  if (vegOnly === 'true') filter.isVeg = true;

  return MenuItem.find(filter).sort({ category: 1, name: 1 });
};

const getAllMenuItemsForOwner = async (ownerId) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId });
  if (!restaurant) throw ApiError.notFound('Restaurant not found');
  return MenuItem.find({ restaurant: restaurant._id }).sort({ category: 1, name: 1 });
};

const updateMenuItem = async (ownerId, itemId, updates) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId });
  if (!restaurant) throw ApiError.notFound('Restaurant not found');

  const item = await MenuItem.findOneAndUpdate(
    { _id: itemId, restaurant: restaurant._id },
    updates,
    { new: true, runValidators: true }
  );
  if (!item) throw ApiError.notFound('Menu item not found');
  return item;
};

const deleteMenuItem = async (ownerId, itemId) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId });
  if (!restaurant) throw ApiError.notFound('Restaurant not found');

  const item = await MenuItem.findOneAndDelete({ _id: itemId, restaurant: restaurant._id });
  if (!item) throw ApiError.notFound('Menu item not found');
  return item;
};

module.exports = {
  createRestaurant,
  getRestaurantByOwner,
  getRestaurantById,
  updateRestaurant,
  deleteRestaurant,
  getAllRestaurants,
  addMenuItem,
  getMenuItems,
  getAllMenuItemsForOwner,
  updateMenuItem,
  deleteMenuItem,
};
