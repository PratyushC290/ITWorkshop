const amqplib = require('amqplib');
const logger = require('../shared/utils/logger');

/**
 * Singleton RabbitMQ connection manager.
 * Maintains a single TCP connection and provides channels on demand.
 * Implements automatic reconnection with exponential backoff.
 */
class RabbitMQConnection {
  constructor() {
    this.connection = null;
    this.channel = null;
    this.isConnecting = false;
    this.isClosing = false;
    this.retryCount = 0;
    this.maxRetries = 10;
  }

  async connect() {
    if (this.connection && this.channel) return this.channel;
    if (this.isConnecting) {
      // Wait for existing connection attempt
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return this.channel;
    }

    this.isConnecting = true;
    this.isClosing = false;

    try {
      this.connection = await amqplib.connect(process.env.RABBITMQ_URL);
      this.channel = await this.connection.createChannel();

      // Set prefetch to process one message at a time per consumer
      await this.channel.prefetch(1);

      this.retryCount = 0;
      logger.info('RabbitMQ connected and channel created');

      // Handle connection close / error
      this.connection.on('close', () => {
        this.connection = null;
        this.channel = null;

        if (this.isClosing) {
          return;
        }

        logger.warn('RabbitMQ connection closed. Reconnecting...');
        this._reconnect();
      });

      this.connection.on('error', (err) => {
        logger.error('RabbitMQ connection error:', err.message);
      });

      this.isConnecting = false;
      return this.channel;
    } catch (error) {
      this.isConnecting = false;
      logger.error('RabbitMQ connection failed:', error.message);
      await this._reconnect();
      return this.channel;
    }
  }

  async _reconnect() {
    if (this.retryCount >= this.maxRetries) {
      logger.error('RabbitMQ max reconnection attempts reached. Giving up.');
      return;
    }

    this.retryCount++;
    const delay = Math.min(1000 * Math.pow(2, this.retryCount), 30000); // Max 30s
    logger.info(`RabbitMQ reconnecting in ${delay / 1000}s (attempt ${this.retryCount}/${this.maxRetries})`);

    await new Promise((resolve) => setTimeout(resolve, delay));
    return this.connect();
  }

  async getChannel() {
    if (!this.channel) {
      await this.connect();
    }
    return this.channel;
  }

  async close() {
    try {
      if (!this.channel && !this.connection) {
        return;
      }

      this.isClosing = true;

      if (this.channel) await this.channel.close();
      if (this.connection) await this.connection.close();
      this.channel = null;
      this.connection = null;
      logger.info('RabbitMQ connection closed gracefully');
    } catch (error) {
      logger.error('Error closing RabbitMQ:', error.message);
    } finally {
      this.channel = null;
      this.connection = null;
    }
  }
}

// Export singleton instance
module.exports = new RabbitMQConnection();
