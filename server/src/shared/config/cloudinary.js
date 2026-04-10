const cloudinary = require('cloudinary').v2;
const logger = require('../utils/logger');

/**
 * Initialize Cloudinary SDK with environment credentials.
 */
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

logger.debug('Cloudinary configured');

module.exports = cloudinary;
