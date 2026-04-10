const rabbitmq = require('./connection');
const logger = require('../shared/utils/logger');

/**
 * Publish a message to a named queue.
 * Ensures the queue exists (durable) before sending.
 *
 * @param {string} queueName - The queue to publish to
 * @param {object} data - The message payload (will be JSON-stringified)
 */
const publishToQueue = async (queueName, data) => {
  try {
    const channel = await rabbitmq.getChannel();
    if (!channel) {
      logger.warn(`Skipping publish for queue [${queueName}] because RabbitMQ is unavailable`);
      return false;
    }

    // Assert queue exists (durable = survives broker restart)
    await channel.assertQueue(queueName, { durable: true });

    // Send persistent message (deliveryMode 2 = written to disk)
    channel.sendToQueue(
      queueName,
      Buffer.from(JSON.stringify(data)),
      { persistent: true }
    );

    logger.debug(`Published to queue [${queueName}]:`, JSON.stringify(data).substring(0, 100));
    return true;
  } catch (error) {
    logger.error(`Failed to publish to queue [${queueName}]:`, error.message);
    return false;
  }
};

module.exports = { publishToQueue };
