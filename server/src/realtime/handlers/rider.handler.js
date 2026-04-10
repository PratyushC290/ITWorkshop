const logger = require('../../shared/utils/logger');

/**
 * Handles rider-related Socket.IO events.
 * - Rider location broadcasting to order rooms.
 * - Rider availability/status updates.
 */
const registerRiderHandlers = (io, socket) => {
  // Rider joins their personal room for assignment notifications
  if (socket.user.role === 'rider') {
    socket.join(`rider:${socket.user.id}`);
    logger.debug(`Rider ${socket.user.email} joined personal room: rider:${socket.user.id}`);
  }

  // Rider sends location update → broadcast to the active order room
  socket.on('rider:update-location', ({ orderId, lat, lng }) => {
    if (socket.user.role !== 'rider') return;

    const locationData = {
      riderId: socket.user.id,
      lat,
      lng,
      timestamp: Date.now(),
    };

    // Broadcast to everyone in the order room (customer + restaurant)
    if (orderId) {
      io.to(`order:${orderId}`).emit('rider:location', locationData);
    }

    logger.debug(`Rider ${socket.user.id} location: [${lat}, ${lng}]`);
  });
};

module.exports = registerRiderHandlers;
