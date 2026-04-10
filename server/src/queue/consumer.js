const rabbitmq = require('./connection');
const logger = require('../shared/utils/logger');

/**
 * Subscribe to a named queue and process messages with the provided handler.
 * Uses manual acknowledgement — messages are only removed from the queue
 * after successful processing.
 *
 * @param {string} queueName - The queue to consume from
 * @param {function} handler - Async function that processes each message payload
 */
const consumeFromQueue = async (queueName, handler) => {
  try {
    const channel = await rabbitmq.getChannel();

    await channel.assertQueue(queueName, { durable: true });

    logger.info(`Consumer listening on queue [${queueName}]`);

    channel.consume(queueName, async (msg) => {
      if (!msg) return;

      try {
        const data = JSON.parse(msg.content.toString());
        logger.debug(`Received from queue [${queueName}]:`, JSON.stringify(data).substring(0, 100));

        await handler(data);

        // Acknowledge successful processing
        channel.ack(msg);
      } catch (error) {
        logger.error(`Error processing message from [${queueName}]:`, error.message);

        // Negative acknowledge — requeue the message for retry
        // Set requeue to false if you want it to go to a dead-letter queue instead
        channel.nack(msg, false, true);
      }
    });
  } catch (error) {
    logger.error(`Failed to set up consumer for [${queueName}]:`, error.message);
    throw error;
  }
};

module.exports = { consumeFromQueue };
