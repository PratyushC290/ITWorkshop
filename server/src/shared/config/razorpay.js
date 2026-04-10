const Razorpay = require('razorpay');
const logger = require('../utils/logger');

/**
 * Lazily initialize Razorpay so the app can boot even when the payment
 * environment variables have not been loaded yet.
 */
let razorpay = null;

const getRazorpay = () => {
  if (razorpay) {
    return razorpay;
  }

  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay credentials are not configured');
  }

  razorpay = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });

  logger.debug('Razorpay SDK initialized');
  return razorpay;
};

module.exports = getRazorpay;
