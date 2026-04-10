const Order = require('./order.model');
const Restaurant = require('../restaurant/restaurant.model');
const MenuItem = require('../restaurant/menu.model');
const Rider = require('../rider/rider.model');
const ApiError = require('../../shared/utils/ApiError');
const { publishToQueue } = require('../../queue/publisher');
const { QUEUE_NAMES, ORDER_STATUS } = require('../../shared/utils/constants');
const logger = require('../../shared/utils/logger');

const STATUS_TRANSITIONS = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PREPARING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PREPARING]: [ORDER_STATUS.READY, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.READY]: [ORDER_STATUS.PICKED_UP, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PICKED_UP]: [ORDER_STATUS.ON_THE_WAY, ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.ON_THE_WAY]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
};

const ensureStatusTransition = (currentStatus, nextStatus, userRole) => {
  if (userRole === 'admin') return;

  if (currentStatus === nextStatus) {
    throw ApiError.badRequest(`Order is already marked as '${nextStatus}'`);
  }

  const allowedStatuses = STATUS_TRANSITIONS[currentStatus] || [];
  if (!allowedStatuses.includes(nextStatus)) {
    throw ApiError.badRequest(
      `Cannot change order status from '${currentStatus}' to '${nextStatus}'`
    );
  }
};

const getEntityId = (value) => {
  if (!value) return null;
  if (value._id) return value._id.toString();
  return value.toString();
};

const assertOrderAccess = async (order, userId, userRole) => {
  if (userRole === 'admin') return;

  if (userRole === 'customer') {
    if (getEntityId(order.customer) !== userId) {
      throw ApiError.forbidden('You are not allowed to access this order');
    }
    return;
  }

  if (userRole === 'restaurant') {
    const restaurant = await Restaurant.findOne({
      _id: getEntityId(order.restaurant),
      owner: userId,
    }).select('_id');

    if (!restaurant) {
      throw ApiError.forbidden('You are not allowed to access this order');
    }
    return;
  }

  if (userRole === 'rider') {
    if (!order.rider) {
      throw ApiError.forbidden('This order is not assigned to any rider yet');
    }

    const rider = await Rider.findOne({
      _id: getEntityId(order.rider),
      userId,
    }).select('_id');

    if (!rider) {
      throw ApiError.forbidden('You are not allowed to access this order');
    }
    return;
  }

  throw ApiError.forbidden('You are not allowed to access this order');
};

/**
 * Place a new order.
 */
const placeOrder = async (customerId, orderData) => {
  const { restaurantId, items, deliveryAddress, paymentMethod, specialInstructions } = orderData;

  // Validate restaurant exists and is active
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant || !restaurant.isActive || restaurant.verificationStatus !== 'approved') {
    throw ApiError.badRequest('Restaurant is not available');
  }
  if (!restaurant.isOpen) {
    throw ApiError.badRequest('Restaurant is currently closed');
  }

  // Fetch menu items and calculate totals
  const menuItemIds = [...new Set(items.map((i) => i.menuItem.toString()))];
  const menuItems = await MenuItem.find({
    _id: { $in: menuItemIds },
    restaurant: restaurantId,
    isAvailable: true,
  });

  if (menuItems.length !== menuItemIds.length) {
    throw ApiError.badRequest('One or more menu items are not available');
  }

  // Build order items with current prices
  const orderItems = items.map((item) => {
    const menuItem = menuItems.find((m) => m._id.toString() === item.menuItem.toString());
    return {
      menuItem: menuItem._id,
      name: menuItem.name,
      price: menuItem.price,
      quantity: item.quantity,
      image: menuItem.image?.url || '',
      isVeg: menuItem.isVeg,
    };
  });

  const itemsTotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = Math.round(itemsTotal * 0.05 * 100) / 100; // 5% GST
  const totalAmount = itemsTotal + restaurant.deliveryFee + tax;

  // Check minimum order amount
  if (itemsTotal < restaurant.minOrderAmount) {
    throw ApiError.badRequest(
      `Minimum order amount is ₹${restaurant.minOrderAmount}`
    );
  }

  const order = await Order.create({
    customer: customerId,
    restaurant: restaurantId,
    items: orderItems,
    itemsTotal,
    deliveryFee: restaurant.deliveryFee,
    tax,
    totalAmount,
    status: ORDER_STATUS.PENDING,
    statusHistory: [{ status: ORDER_STATUS.PENDING, timestamp: new Date() }],
    deliveryAddress,
    payment: { method: paymentMethod },
    specialInstructions,
    estimatedDeliveryTime: new Date(Date.now() + restaurant.avgPrepTime * 60 * 1000 + 20 * 60 * 1000),
  });

  // COD orders are immediately actionable, so notify the restaurant right away.
  if (paymentMethod === 'cod') {
    await publishToQueue(QUEUE_NAMES.ORDER_NEW, {
      orderId: order._id,
      restaurantId,
      customerId,
      items: orderItems,
      totalAmount,
      pickupLocation: restaurant.location,
      deliveryLocation: deliveryAddress.coordinates,
    });
  }

  logger.info(`Order placed: ${order._id} — ₹${totalAmount}`);

  return order;
};

/**
 * Update order status (restaurant or rider action).
 */
const updateOrderStatus = async (orderId, userId, userRole, { status, note, cancellationReason }) => {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');

  // Authorization: check who is allowed to make this status change
  const allowedTransitions = {
    restaurant: ['confirmed', 'preparing', 'ready', 'cancelled'],
    rider: ['picked_up', 'on_the_way', 'delivered'],
    customer: ['cancelled'],
    admin: Object.values(ORDER_STATUS),
  };

  if (!allowedTransitions[userRole]?.includes(status)) {
    throw ApiError.forbidden(`${userRole} cannot set status to '${status}'`);
  }

  if (
    userRole === 'restaurant' &&
    status !== ORDER_STATUS.CANCELLED &&
    order.payment?.method === 'online' &&
    order.payment?.status !== 'completed'
  ) {
    throw ApiError.badRequest('This order is waiting for online payment confirmation');
  }

  await assertOrderAccess(order, userId, userRole);
  ensureStatusTransition(order.status, status, userRole);

  if (userRole === 'customer' && status === ORDER_STATUS.CANCELLED) {
    const cancellableStatuses = [ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED];
    if (!cancellableStatuses.includes(order.status)) {
      throw ApiError.badRequest('Customers can only cancel pending or confirmed orders');
    }
  }

  order.status = status;
  order.statusHistory.push({ status, timestamp: new Date(), note: note || '' });

  if (status === ORDER_STATUS.CANCELLED) {
    order.cancellationReason = cancellationReason || 'No reason provided';
  }

  if (status === ORDER_STATUS.DELIVERED) {
    order.actualDeliveryTime = new Date();
  }

  await order.save();

  // If Restaurant marks order as preparing, queue Rider assignment
  if (status === ORDER_STATUS.PREPARING && !order.rider) {
    const restaurant = await Restaurant.findById(order.restaurant).select('location');

    await publishToQueue(QUEUE_NAMES.RIDER_ASSIGN, {
      orderId: order._id,
      restaurantId: order.restaurant,
      pickupLocation: restaurant?.location,
      deliveryLocation: order.deliveryAddress.coordinates,
    });
    logger.info(`Order ${orderId} is preparing — Rider assignment queued.`);
  }

  if (status === ORDER_STATUS.CANCELLED && order.rider) {
    await Rider.findByIdAndUpdate(order.rider, {
      isAvailable: true,
      currentOrder: null,
    });
  }

  if (status === ORDER_STATUS.DELIVERED && order.rider) {
    await Rider.findByIdAndUpdate(order.rider, {
      isAvailable: true,
      currentOrder: null,
    });
  }

  // Notify via RabbitMQ → notification worker → Socket.IO
  await publishToQueue(QUEUE_NAMES.ORDER_STATUS_CHANGED, {
    orderId: order._id,
    status,
    customerId: order.customer,
    restaurantId: order.restaurant,
    riderId: order.rider,
    message: note || `Order status changed to ${status}`,
  });

  logger.info(`Order ${orderId} status → ${status}`);

  return order;
};

/**
 * Get orders for a customer.
 */
const getCustomerOrders = async (customerId, query = {}) => {
  const { page = 1, limit = 10, status } = query;
  const filter = { customer: customerId };
  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('restaurant', 'name logo location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Order.countDocuments(filter),
  ]);

  return { orders, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } };
};

/**
 * Get orders for a restaurant.
 */
const getRestaurantOrders = async (restaurantId, query = {}) => {
  const { page = 1, limit = 20, status } = query;
  const filter = {
    restaurant: restaurantId,
    $or: [
      { 'payment.method': 'cod' },
      { 'payment.status': 'completed' },
    ],
  };
  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('customer', 'name phone')
      .populate('rider')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit)),
    Order.countDocuments(filter),
  ]);

  return { orders, pagination: { page: parseInt(page), limit: parseInt(limit), total, pages: Math.ceil(total / parseInt(limit)) } };
};

const getOrderById = async (orderId, requester) => {
  const order = await Order.findById(orderId)
    .populate('customer', 'name email phone')
    .populate('restaurant', 'name phone location logo')
    .populate('rider');

  if (!order) throw ApiError.notFound('Order not found');

  await assertOrderAccess(order, requester.id, requester.role);
  return order;
};

/**
 * Get orders assigned to a rider.
 */
const getRiderOrders = async (riderId, query = {}) => {
  const { status } = query;
  const filter = { rider: riderId };
  if (status) filter.status = status;

  return Order.find(filter)
    .populate('customer', 'name phone address')
    .populate('restaurant', 'name phone location')
    .sort({ createdAt: -1 });
};

module.exports = {
  placeOrder,
  updateOrderStatus,
  getCustomerOrders,
  getRestaurantOrders,
  getOrderById,
  getRiderOrders,
};
