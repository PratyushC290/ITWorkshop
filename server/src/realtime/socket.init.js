const { Server } = require('socket.io');
const socketAuth = require('./socket.auth');
const logger = require('../shared/utils/logger');

let io = null;

/**
 * Initialize Socket.IO and attach it to the HTTP server.
 * This is called once during server startup.
 *
 * @param {import('http').Server} httpServer - The Node.js HTTP server instance
 * @returns {import('socket.io').Server} The Socket.IO server instance
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // Apply JWT authentication middleware
  io.use(socketAuth);

  logger.info('Socket.IO initialized');

  return io;
};

/**
 * Get the Socket.IO server instance.
 * Used by other modules to emit events without importing the HTTP server.
 */
const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO has not been initialized. Call initSocket(httpServer) first.');
  }
  return io;
};

module.exports = { initSocket, getIO };
