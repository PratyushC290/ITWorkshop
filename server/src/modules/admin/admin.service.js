const User = require('../auth/auth.model');
const Restaurant = require('../restaurant/restaurant.model');
const Rider = require('../rider/rider.model');
const Order = require('../order/order.model');
const Payment = require('../payment/payment.model');
const ApiError = require('../../shared/utils/ApiError');
const logger = require('../../shared/utils/logger');

// ─────────────────────────────────────────────
// VERIFICATION
// ─────────────────────────────────────────────

const getPendingRestaurants = async () => {
  return Restaurant.find({ verificationStatus: 'pending' })
    .populate('owner', 'name email phone')
    .sort({ createdAt: -1 });
};

const getPendingRiders = async () => {
  return Rider.find({ verificationStatus: 'pending' })
    .populate('userId', 'name email phone')
    .sort({ createdAt: -1 });
};

const verifyRestaurant = async (restaurantId, { status, rejectionReason }) => {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw ApiError.notFound('Restaurant not found');

  restaurant.verificationStatus = status;
  if (status === 'approved') {
    restaurant.isActive = true;
  }
  await restaurant.save();

  // Update owner's verification status too
  await User.findByIdAndUpdate(restaurant.owner, { verificationStatus: status });

  logger.info(`Restaurant ${restaurant.name} verification: ${status}`);
  return restaurant;
};

const verifyRider = async (riderId, { status, rejectionReason }) => {
  const rider = await Rider.findById(riderId);
  if (!rider) throw ApiError.notFound('Rider not found');

  rider.verificationStatus = status;
  rider.isVerified = status === 'approved';
  await rider.save();

  // Update user's verification status
  await User.findByIdAndUpdate(rider.userId, { verificationStatus: status });

  logger.info(`Rider ${riderId} verification: ${status}`);
  return rider;
};

// ─────────────────────────────────────────────
// DASHBOARD / ANALYTICS
// ─────────────────────────────────────────────

const getDashboardStats = async () => {
  const [
    totalUsers,
    totalRestaurants,
    totalRiders,
    totalOrders,
    pendingRestaurants,
    pendingRiders,
    activeOrders,
    revenueResult,
  ] = await Promise.all([
    User.countDocuments(),
    Restaurant.countDocuments(),
    Rider.countDocuments(),
    Order.countDocuments(),
    Restaurant.countDocuments({ verificationStatus: 'pending' }),
    Rider.countDocuments({ verificationStatus: 'pending' }),
    Order.countDocuments({ status: { $nin: ['delivered', 'cancelled'] } }),
    Payment.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]),
  ]);

  const totalRevenue = revenueResult.length > 0 ? revenueResult[0].total : 0;

  return {
    totalUsers,
    totalRestaurants,
    totalRiders,
    totalOrders,
    pendingRestaurants,
    pendingRiders,
    activeOrders,
    totalRevenue,
  };
};

const getAllUsers = async (query = {}) => {
  const { page = 1, limit = 20, role, search } = query;
  const filter = {};

  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit)),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
  };
};

const getAllOrders = async (query = {}) => {
  const { page = 1, limit = 20, status } = query;
  const filter = {};
  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'name email')
      .populate('restaurant', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) },
  };
};

const toggleUserStatus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  user.isActive = !user.isActive;
  await user.save();
  logger.info(`User ${userId} status toggled to ${user.isActive ? 'active' : 'inactive'}`);
  return user;
};

module.exports = {
  getPendingRestaurants,
  getPendingRiders,
  verifyRestaurant,
  verifyRider,
  getDashboardStats,
  getAllUsers,
  getAllOrders,
  toggleUserStatus,
};
