require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../modules/auth/auth.model');
const logger = require('../shared/utils/logger');

/**
 * Seed an admin user so you can immediately access the admin dashboard.
 * Run: npm run seed
 */
const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info('Connected to MongoDB for seeding');

    const adminEmail = 'admin@zomato-clone.com';
    const existing = await User.findOne({ email: adminEmail });

    if (existing) {
      logger.info('Admin user already exists. Skipping seed.');
      process.exit(0);
    }

    await User.create({
      name: 'Admin',
      email: adminEmail,
      password: 'admin123',
      phone: '+91-9999999999',
      role: 'admin',
      verificationStatus: 'approved',
      isActive: true,
    });

    logger.info('✅ Admin user seeded successfully');
    logger.info('   Email: admin@zomato-clone.com');
    logger.info('   Password: admin123');
    logger.info('   ⚠️  Change this password immediately in production!');

    process.exit(0);
  } catch (error) {
    logger.error('Seeding failed:', error.message);
    process.exit(1);
  }
};

seedAdmin();
