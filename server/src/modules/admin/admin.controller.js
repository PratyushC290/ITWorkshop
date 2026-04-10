const adminService = require('./admin.service');
const ApiResponse = require('../../shared/utils/ApiResponse');

// ─── Verification ───
const getPendingRestaurants = async (req, res, next) => {
  try {
    const restaurants = await adminService.getPendingRestaurants();
    ApiResponse.ok(restaurants).send(res);
  } catch (error) {
    next(error);
  }
};

const getPendingRiders = async (req, res, next) => {
  try {
    const riders = await adminService.getPendingRiders();
    ApiResponse.ok(riders).send(res);
  } catch (error) {
    next(error);
  }
};

const verifyRestaurant = async (req, res, next) => {
  try {
    const restaurant = await adminService.verifyRestaurant(req.params.id, req.body);
    ApiResponse.ok(restaurant, 'Restaurant verification updated').send(res);
  } catch (error) {
    next(error);
  }
};

const verifyRider = async (req, res, next) => {
  try {
    const rider = await adminService.verifyRider(req.params.id, req.body);
    ApiResponse.ok(rider, 'Rider verification updated').send(res);
  } catch (error) {
    next(error);
  }
};

// ─── Dashboard ───
const getDashboardStats = async (req, res, next) => {
  try {
    const stats = await adminService.getDashboardStats();
    ApiResponse.ok(stats).send(res);
  } catch (error) {
    next(error);
  }
};

const getAllUsers = async (req, res, next) => {
  try {
    const result = await adminService.getAllUsers(req.query);
    ApiResponse.ok(result).send(res);
  } catch (error) {
    next(error);
  }
};

const getAllOrders = async (req, res, next) => {
  try {
    const result = await adminService.getAllOrders(req.query);
    ApiResponse.ok(result).send(res);
  } catch (error) {
    next(error);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await adminService.toggleUserStatus(req.params.id);
    ApiResponse.ok(user, `User ${user.isActive ? 'activated' : 'deactivated'}`).send(res);
  } catch (error) {
    next(error);
  }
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
