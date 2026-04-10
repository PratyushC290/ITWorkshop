const orderService = require('./order.service');
const Restaurant = require('../restaurant/restaurant.model');
const ApiResponse = require('../../shared/utils/ApiResponse');
const ApiError = require('../../shared/utils/ApiError');

const placeOrder = async (req, res, next) => {
  try {
    const order = await orderService.placeOrder(req.user.id, req.body);
    ApiResponse.created(order, 'Order placed successfully').send(res);
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const order = await orderService.updateOrderStatus(
      req.params.id,
      req.user.id,
      req.user.role,
      req.body
    );
    ApiResponse.ok(order, 'Order status updated').send(res);
  } catch (error) {
    next(error);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const result = await orderService.getCustomerOrders(req.user.id, req.query);
    ApiResponse.ok(result).send(res);
  } catch (error) {
    next(error);
  }
};

const getRestaurantOrders = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findOne({ owner: req.user.id });
    if (!restaurant) return next(ApiError.notFound('Restaurant not found'));

    const result = await orderService.getRestaurantOrders(restaurant._id, req.query);
    ApiResponse.ok(result).send(res);
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const order = await orderService.getOrderById(req.params.id, req.user);
    ApiResponse.ok(order).send(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  placeOrder,
  updateOrderStatus,
  getMyOrders,
  getRestaurantOrders,
  getOrderById,
};
