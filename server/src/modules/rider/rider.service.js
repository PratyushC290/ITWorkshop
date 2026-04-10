const Rider = require('./rider.model');
const Order = require('../order/order.model');
const ApiError = require('../../shared/utils/ApiError');
const logger = require('../../shared/utils/logger');
const { ORDER_STATUS } = require('../../shared/utils/constants');

const createProfile = async (userId, data) => {
  const existing = await Rider.findOne({ userId });
  if (existing) throw ApiError.conflict('Rider profile already exists');

  const profileData = { ...data, userId };
  if (typeof profileData.isAvailable === 'boolean' && typeof profileData.isOnline !== 'boolean') {
    profileData.isOnline = profileData.isAvailable;
  }

  const rider = await Rider.create(profileData);
  logger.info(`Rider profile created for user ${userId}`);
  return rider;
};

const getProfile = async (userId) => {
  const rider = await Rider.findOne({ userId }).populate('userId', 'name email phone avatar');
  if (!rider) throw ApiError.notFound('Rider profile not found');
  return rider;
};

const updateLocation = async (userId, { lat, lng }) => {
  const rider = await Rider.findOneAndUpdate(
    { userId },
    {
      currentLocation: {
        type: 'Point',
        coordinates: [lng, lat], // GeoJSON: [longitude, latitude]
      },
    },
    { new: true }
  );
  if (!rider) throw ApiError.notFound('Rider profile not found');
  return rider;
};

const updateAvailability = async (userId, { isAvailable, isOnline }) => {
  const rider = await Rider.findOne({ userId });
  if (!rider) throw ApiError.notFound('Rider profile not found');

  if (typeof isAvailable === 'boolean' && isAvailable && rider.verificationStatus !== 'approved') {
    throw ApiError.forbidden('Your rider profile is not verified yet');
  }

  if (rider.currentOrder && isAvailable) {
    throw ApiError.badRequest('You already have an active delivery');
  }

  const updates = {};
  if (typeof isAvailable === 'boolean') updates.isAvailable = isAvailable;
  if (typeof isOnline === 'boolean') updates.isOnline = isOnline;
  if (isOnline === false) updates.isAvailable = false;
  if (isAvailable === false && typeof isOnline !== 'boolean') updates.isOnline = false;

  return Rider.findOneAndUpdate({ userId }, updates, { new: true });
};

const acceptDelivery = async (userId, orderId) => {
  const rider = await Rider.findOne({ userId });
  if (!rider) throw ApiError.notFound('Rider profile not found');
  if (!rider.isVerified) throw ApiError.forbidden('Your rider profile is not verified yet');

  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (!order.rider || order.rider.toString() !== rider._id.toString()) {
    throw ApiError.forbidden('This delivery is not assigned to you');
  }
  if (![ORDER_STATUS.READY, ORDER_STATUS.PICKED_UP].includes(order.status)) {
    throw ApiError.badRequest('Order is not ready for pickup yet');
  }
  if (rider.currentOrder && rider.currentOrder.toString() !== orderId) {
    throw ApiError.conflict('You already have an active delivery');
  }

  rider.isAvailable = false;
  rider.isOnline = true;
  rider.currentOrder = orderId;
  await rider.save();

  logger.info(`Rider ${userId} accepted delivery for order ${orderId}`);
  return rider;
};

const completeDelivery = async (userId, orderId) => {
  const rider = await Rider.findOne({ userId });
  if (!rider) throw ApiError.notFound('Rider profile not found');

  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (!order.rider || order.rider.toString() !== rider._id.toString()) {
    throw ApiError.forbidden('This delivery is not assigned to you');
  }
  if (![ORDER_STATUS.PICKED_UP, ORDER_STATUS.ON_THE_WAY].includes(order.status)) {
    throw ApiError.badRequest('Order cannot be completed yet');
  }

  // Calculate earnings (delivery fee)
  const earnings = order.deliveryFee || 30;

  rider.isAvailable = true;
  rider.currentOrder = null;
  rider.totalDeliveries += 1;
  rider.totalEarnings += earnings;
  await rider.save();

  logger.info(`Rider ${userId} completed delivery ${orderId} — earned ₹${earnings}`);
  return rider;
};

const getActiveDelivery = async (userId) => {
  const rider = await Rider.findOne({ userId });
  if (!rider || !rider.currentOrder) return null;

  const order = await Order.findById(rider.currentOrder)
    .populate('customer', 'name phone address')
    .populate('restaurant', 'name phone location address');

  return order;
};

const getEarnings = async (userId) => {
  const rider = await Rider.findOne({ userId });
  if (!rider) throw ApiError.notFound('Rider profile not found');

  // Get today's completed deliveries
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todayOrders = await Order.countDocuments({
    rider: rider._id,
    status: 'delivered',
    actualDeliveryTime: { $gte: today },
  });

  return {
    totalDeliveries: rider.totalDeliveries,
    totalEarnings: rider.totalEarnings,
    todayDeliveries: todayOrders,
    rating: rider.rating,
  };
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
};
