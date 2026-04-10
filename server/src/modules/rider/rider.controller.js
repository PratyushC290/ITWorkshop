const riderService = require('./rider.service');
const orderService = require('../order/order.service');
const ApiResponse = require('../../shared/utils/ApiResponse');

const createProfile = async (req, res, next) => {
  try {
    const rider = await riderService.createProfile(req.user.id, req.body);
    ApiResponse.created(rider, 'Rider profile created').send(res);
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const rider = await riderService.getProfile(req.user.id);
    ApiResponse.ok(rider).send(res);
  } catch (error) {
    next(error);
  }
};

const updateLocation = async (req, res, next) => {
  try {
    const rider = await riderService.updateLocation(req.user.id, req.body);
    ApiResponse.ok(rider, 'Location updated').send(res);
  } catch (error) {
    next(error);
  }
};

const updateAvailability = async (req, res, next) => {
  try {
    const rider = await riderService.updateAvailability(req.user.id, req.body);
    ApiResponse.ok(rider, 'Availability updated').send(res);
  } catch (error) {
    next(error);
  }
};

const acceptDelivery = async (req, res, next) => {
  try {
    await riderService.acceptDelivery(req.user.id, req.params.orderId);
    const order = await orderService.updateOrderStatus(
      req.params.orderId,
      req.user.id,
      'rider',
      { status: 'picked_up' }
    );
    ApiResponse.ok(order, 'Delivery accepted').send(res);
  } catch (error) {
    next(error);
  }
};

const completeDelivery = async (req, res, next) => {
  try {
    // Mark rider as available and update earnings
    await riderService.completeDelivery(req.user.id, req.params.orderId);
    // Update order status to delivered
    const order = await orderService.updateOrderStatus(
      req.params.orderId,
      req.user.id,
      'rider',
      { status: 'delivered' }
    );
    ApiResponse.ok(order, 'Delivery completed').send(res);
  } catch (error) {
    next(error);
  }
};

const getActiveDelivery = async (req, res, next) => {
  try {
    const order = await riderService.getActiveDelivery(req.user.id);
    ApiResponse.ok(order).send(res);
  } catch (error) {
    next(error);
  }
};

const getEarnings = async (req, res, next) => {
  try {
    const earnings = await riderService.getEarnings(req.user.id);
    ApiResponse.ok(earnings).send(res);
  } catch (error) {
    next(error);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const Rider = require('./rider.model');
    const rider = await Rider.findOne({ userId: req.user.id });
    if (!rider) return ApiResponse.ok([]).send(res);

    const orders = await orderService.getRiderOrders(rider._id, req.query);
    ApiResponse.ok(orders).send(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createProfile,
  getProfile,
  updateLocation,
  updateAvailability,
  acceptDelivery,
  completeDelivery,
  getActiveDelivery,
  getEarnings,
  getMyOrders,
};
