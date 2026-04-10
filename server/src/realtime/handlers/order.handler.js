const logger = require('../../shared/utils/logger');
const { SOCKET_EVENTS } = require('../../shared/utils/constants');

/**
 * Handles order-related Socket.IO events.
 * - Joins order rooms so customer/restaurant/rider all receive updates.
 * - Emits order status changes and sound alerts.
 */
const registerOrderHandlers = (io, socket) => {
  // Join an order room to receive updates for that specific order
  socket.on('order:join', (orderId) => {
    socket.join(`order:${orderId}`);
    logger.debug(`${socket.user.email} joined order room: order:${orderId}`);
  });

  // Leave an order room
  socket.on('order:leave', (orderId) => {
    socket.leave(`order:${orderId}`);
    logger.debug(`${socket.user.email} left order room: order:${orderId}`);
  });
};

module.exports = registerOrderHandlers;
