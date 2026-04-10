const multer = require('multer');
const cloudinary = require('../config/cloudinary');

/**
 * Multer middleware using memory storage.
 * After upload, call `uploadToCloudinary(file)` to push to Cloudinary.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and WebP images are allowed'), false);
    }
  },
});

/**
 * Upload a Multer file buffer to Cloudinary.
 * @param {Object} file - Multer file object (from req.file)
 * @returns {Promise<{url: string, publicId: string}>}
 */
const uploadToCloudinary = (file) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'zomato-clone',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        transformation: [{ width: 800, height: 800, crop: 'limit', quality: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(file.buffer);
  });
};

module.exports = { upload, uploadToCloudinary };
