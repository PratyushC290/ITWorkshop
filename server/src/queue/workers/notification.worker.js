const { consumeFromQueue } = require('../consumer');
const { QUEUE_NAMES, SOCKET_EVENTS } = require('../../shared/utils/constants');
const logger = require('../../shared/utils/logger');

/**
 * Notification worker — processes order status change events
 * and pushes real-time notifications to the relevant clients.
 */
const startNotificationWorker = async (io) => {
  await consumeFromQueue(QUEUE_NAMES.ORDER_STATUS_CHANGED, async (data) => {
    const { orderId, status, customerId, restaurantId, riderId, message } = data;
    logger.info(`Notification: Order ${orderId} status → ${status}`);

    const notification = {
      orderId,
      status,
      message: message || `Order status updated to: ${status}`,
      timestamp: Date.now(),
    };

    // Notify everyone in the order room
    io.to(`order:${orderId}`).emit(SOCKET_EVENTS.ORDER_STATUS_UPDATE, notification);

    // Status-specific sound alerts
    if (status === 'confirmed') {
      // Restaurant confirmed — notify customer
      io.to(`order:${orderId}`).emit(SOCKET_EVENTS.SOUND_ALERT, { type: 'order-received' });
    }

    if (status === 'picked_up') {
      // Rider picked up food — notify customer
      io.to(`order:${orderId}`).emit(SOCKET_EVENTS.SOUND_ALERT, { type: 'delivery-accepted' });
    }

    if (status === 'delivered') {
      io.to(`order:${orderId}`).emit(SOCKET_EVENTS.SOUND_ALERT, { type: 'order-received' });
    }

    logger.info(`Notification sent for order ${orderId} — status: ${status}`);
  });
};

module.exports = startNotificationWorker;
