const crypto = require('crypto');
const getRazorpay = require('../../shared/config/razorpay');
const Payment = require('./payment.model');
const Order = require('../order/order.model');
const Restaurant = require('../restaurant/restaurant.model');
const ApiError = require('../../shared/utils/ApiError');
const { publishToQueue } = require('../../queue/publisher');
const { QUEUE_NAMES } = require('../../shared/utils/constants');
const logger = require('../../shared/utils/logger');

/**
 * Create a Razorpay order for payment.
 */
const createPaymentOrder = async (customerId, orderId) => {
  const order = await Order.findById(orderId);
  if (!order) throw ApiError.notFound('Order not found');
  if (order.customer.toString() !== customerId) {
    throw ApiError.forbidden('Not your order');
  }
  if (order.payment.status === 'completed') {
    throw ApiError.badRequest('Order is already paid');
  }
  if (order.payment.method === 'cod') {
    throw ApiError.badRequest('Online payment cannot be created for a cash on delivery order');
  }

  const existingPendingPayment = await Payment.findOne({
    order: order._id,
    status: 'pending',
  }).sort({ createdAt: -1 });

  if (existingPendingPayment) {
    return {
      razorpayOrderId: existingPendingPayment.razorpayOrderId,
      amount: Math.round(order.totalAmount * 100),
      currency: existingPendingPayment.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      paymentId: existingPendingPayment._id,
    };
  }

  // Create Razorpay order (amount in paise — ₹1 = 100 paise)
  const razorpay = getRazorpay();
  const razorpayOrder = await razorpay.orders.create({
    amount: Math.round(order.totalAmount * 100),
    currency: 'INR',
    receipt: `order_${order._id}`,
    notes: {
      orderId: order._id.toString(),
      customerId,
    },
  });

  // Store payment record
  const payment = await Payment.create({
    order: order._id,
    customer: customerId,
    amount: order.totalAmount,
    razorpayOrderId: razorpayOrder.id,
  });

  // Update order with Razorpay order ID
  order.payment.razorpayOrderId = razorpayOrder.id;
  await order.save();

  logger.info(`Razorpay order created: ${razorpayOrder.id} for order ${orderId}`);

  return {
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    paymentId: payment._id,
  };
};

/**
 * Verify Razorpay payment signature (HMAC-SHA256).
 */
const verifyPayment = async (customerId, { razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
  // Generate expected signature
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  if (expectedSignature !== razorpaySignature) {
    throw ApiError.badRequest('Payment verification failed — invalid signature');
  }

  // Update payment record
  const payment = await Payment.findOne({ razorpayOrderId });

  if (!payment) throw ApiError.notFound('Payment record not found');
  if (payment.customer.toString() !== customerId) {
    throw ApiError.forbidden('You are not allowed to verify this payment');
  }
  if (payment.status === 'completed') {
    return payment;
  }

  payment.razorpayPaymentId = razorpayPaymentId;
  payment.razorpaySignature = razorpaySignature;
  payment.status = 'completed';
  await payment.save();

  // Update order payment status
  const order = await Order.findByIdAndUpdate(payment.order, {
    'payment.status': 'completed',
    'payment.razorpayPaymentId': razorpayPaymentId,
  }, { new: true });

  if (order) {
    const restaurant = await Restaurant.findById(order.restaurant).select('location');

    await publishToQueue(QUEUE_NAMES.ORDER_NEW, {
      orderId: order._id,
      restaurantId: order.restaurant,
      customerId,
      items: order.items,
      totalAmount: order.totalAmount,
      pickupLocation: restaurant?.location,
      deliveryLocation: order.deliveryAddress.coordinates,
    });
  }

  logger.info(`Payment verified: ${razorpayPaymentId} for order ${payment.order}`);

  return payment;
};

/**
 * Get payment details for an order.
 */
const getPaymentByOrder = async (orderId, requester) => {
  const payment = await Payment.findOne({ order: orderId });
  if (!payment) throw ApiError.notFound('Payment not found');

  const order = await Order.findById(payment.order).select('customer restaurant');
  if (!order) throw ApiError.notFound('Order not found');

  if (requester.role === 'admin') {
    return payment;
  }

  if (requester.role === 'customer' && order.customer.toString() === requester.id) {
    return payment;
  }

  if (requester.role === 'restaurant') {
    const restaurant = await Restaurant.findOne({
      _id: order.restaurant,
      owner: requester.id,
    }).select('_id');

    if (restaurant) {
      return payment;
    }
  }

  throw ApiError.forbidden('You are not allowed to access this payment');
};

module.exports = {
  createPaymentOrder,
  verifyPayment,
  getPaymentByOrder,
};
