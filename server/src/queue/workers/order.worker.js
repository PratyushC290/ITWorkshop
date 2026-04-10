const { consumeFromQueue } = require('../consumer');
const { publishToQueue } = require('../publisher');
const { QUEUE_NAMES, SOCKET_EVENTS } = require('../../shared/utils/constants');
const logger = require('../../shared/utils/logger');

/**
 * Order worker — processes new order events from the order.new queue.
 * Responsibilities:
 *   1. Notify the restaurant via Socket.IO
 *   2. Queue a rider assignment task
 *   3. Send order confirmation notification
 */
const startOrderWorker = async (io) => {
  await consumeFromQueue(QUEUE_NAMES.ORDER_NEW, async (data) => {
    const { orderId, restaurantId, customerId, items, totalAmount } = data;
    logger.info(`Processing new order: ${orderId} for restaurant: ${restaurantId}`);

    // 1. Notify restaurant dashboard via Socket.IO
    io.to(`restaurant:${restaurantId}`).emit(SOCKET_EVENTS.ORDER_NEW, {
      orderId,
      customerId,
      items,
      totalAmount,
      timestamp: Date.now(),
    });

    // 2. Emit sound alert to restaurant
    io.to(`restaurant:${restaurantId}`).emit(SOCKET_EVENTS.SOUND_ALERT, {
      type: 'order-received',
    });

    logger.info(`Order ${orderId} processed — restaurant notified`);
  });
};

module.exports = startOrderWorker;
