const logger = require('../shared/utils/logger');
const registerOrderHandlers = require('./handlers/order.handler');
const registerRiderHandlers = require('./handlers/rider.handler');
const registerNotificationHandlers = require('./handlers/notification.handler');

/**
 * Registers all Socket.IO event handlers on the given io instance.
 * Called once during server startup after Socket.IO is initialized.
 *
 * @param {import('socket.io').Server} io
 */
const registerSocketHandlers = (io) => {
  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.user.email} (${socket.user.role}) [${socket.id}]`);

    // Register domain-specific handlers
    registerOrderHandlers(io, socket);
    registerRiderHandlers(io, socket);
    registerNotificationHandlers(io, socket);

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.user.email} [${socket.id}] — ${reason}`);
    });

    // Handle errors
    socket.on('error', (error) => {
      logger.error(`Socket error [${socket.id}]:`, error.message);
    });
  });
};

module.exports = registerSocketHandlers;
