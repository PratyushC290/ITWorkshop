require('dotenv').config();

const http = require('http');
const app = require('./app');
const connectDB = require('./shared/config/db');
const { initSocket } = require('./realtime/socket.init');
const registerSocketHandlers = require('./realtime/index');
const rabbitmq = require('./queue/connection');
const startOrderWorker = require('./queue/workers/order.worker');
const startRiderWorker = require('./queue/workers/rider.worker');
const startNotificationWorker = require('./queue/workers/notification.worker');
const logger = require('./shared/utils/logger');

const PORT = process.env.PORT || 5000;
let isShuttingDown = false;

/**
 * Boot sequence:
 * 1. Connect to MongoDB
 * 2. Create HTTP server + attach Socket.IO
 * 3. Connect to RabbitMQ + start workers
 * 4. Listen on PORT
 */
const startServer = async () => {
  try {
    // 1. MongoDB
    await connectDB();

    // 2. HTTP server + Socket.IO
    const httpServer = http.createServer(app);
    const io = initSocket(httpServer);
    registerSocketHandlers(io);

    // 3. RabbitMQ (non-blocking — server starts even if RabbitMQ is temporarily down)
    try {
      await rabbitmq.connect();
      await startOrderWorker(io);
      await startRiderWorker(io);
      await startNotificationWorker(io);
      logger.info('RabbitMQ workers started');
    } catch (err) {
      logger.warn('RabbitMQ not available — workers will retry:', err.message);
    }

    // 4. Start listening
    httpServer.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV || 'development'}]`);
      logger.info(`   Health: http://localhost:${PORT}/api/health`);
      logger.info(`   Socket.IO: ws://localhost:${PORT}`);
    });

    // Graceful shutdown
    const shutdown = async (signal) => {
      if (isShuttingDown) {
        return;
      }
      isShuttingDown = true;

      logger.info(`${signal} received. Shutting down gracefully...`);
      await rabbitmq.close();
      httpServer.close(() => {
        logger.info('HTTP server closed');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();
