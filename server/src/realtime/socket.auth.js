const jwt = require('jsonwebtoken');
const logger = require('../shared/utils/logger');

/**
 * Socket.IO authentication middleware.
 * Verifies JWT from the handshake auth object before allowing connection.
 * Attach to io.use() — runs once per connection attempt.
 */
const socketAuth = (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error('Authentication token is required'));
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    // Attach user data to the socket instance for use in handlers
    socket.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };

    logger.debug(`Socket authenticated: ${decoded.email} (${decoded.role})`);
    next();
  } catch (error) {
    logger.warn('Socket auth failed:', error.message);
    next(new Error('Invalid or expired token'));
  }
};

module.exports = socketAuth;
