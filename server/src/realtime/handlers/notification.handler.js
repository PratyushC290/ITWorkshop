const logger = require('../../shared/utils/logger');
const Restaurant = require('../../modules/restaurant/restaurant.model');

/**
 * Handles notification-related Socket.IO events.
 * - Restaurant joins its notification room for new orders.
 * - Admin joins the admin room for verification requests.
 */
const registerNotificationHandlers = (io, socket) => {
  // Restaurant owner joins their restaurant room for order notifications
  if (socket.user.role === 'restaurant') {
    Restaurant.findOne({ owner: socket.user.id })
      .select('_id')
      .then((restaurant) => {
        if (!restaurant) return;

        socket.join(`restaurant:${restaurant._id}`);
        logger.debug(`Restaurant ${socket.user.email} auto-joined room: restaurant:${restaurant._id}`);
      })
      .catch((error) => {
        logger.warn(`Failed to auto-join restaurant room for ${socket.user.email}: ${error.message}`);
      });

    socket.on('restaurant:join', (restaurantId) => {
      socket.join(`restaurant:${restaurantId}`);
      logger.debug(`Restaurant ${socket.user.email} joined room: restaurant:${restaurantId}`);
    });
  }

  // Admin joins the admin room
  if (socket.user.role === 'admin') {
    socket.join('admin');
    logger.debug(`Admin ${socket.user.email} joined admin room`);
  }
};

module.exports = registerNotificationHandlers;
