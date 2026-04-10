const jwt = require('jsonwebtoken');
const User = require('./auth.model');
const ApiError = require('../../shared/utils/ApiError');
const logger = require('../../shared/utils/logger');
const { ROLES, VERIFICATION_STATUS } = require('../../shared/utils/constants');

/**
 * Generate a JWT access token (short-lived).
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    process.env.JWT_ACCESS_SECRET,
    { expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m' }
  );
};

/**
 * Generate a JWT refresh token (long-lived).
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d' }
  );
};

/**
 * Register a new user.
 */
const register = async ({ name, email, password, phone, role }) => {
  const normalizedRole = role || ROLES.CUSTOMER;

  if (normalizedRole === ROLES.ADMIN) {
    throw ApiError.forbidden('Admin accounts cannot be created through public registration');
  }

  // Check for existing user
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict('User with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    phone,
    role: normalizedRole,
    verificationStatus:
      normalizedRole === ROLES.CUSTOMER
        ? VERIFICATION_STATUS.APPROVED
        : VERIFICATION_STATUS.PENDING,
  });

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Store refresh token in DB
  user.refreshToken = refreshToken;
  await user.save();

  logger.info(`User registered: ${user.email} (${user.role})`);

  return {
    user,
    accessToken,
    refreshToken,
  };
};

/**
 * Login an existing user.
 */
const login = async ({ email, password }) => {
  // Explicitly select password since it's excluded by default
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  if (!user.isActive) {
    throw ApiError.forbidden('Your account has been deactivated. Contact support.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Update refresh token in DB
  user.refreshToken = refreshToken;
  await user.save();

  logger.info(`User logged in: ${user.email}`);

  return {
    user,
    accessToken,
    refreshToken,
  };
};

/**
 * Refresh the access token using a valid refresh token.
 */
const refreshAccessToken = async (refreshToken) => {
  if (!refreshToken) {
    throw ApiError.unauthorized('Refresh token is required');
  }

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.id).select('+refreshToken');

  if (!user || user.refreshToken !== refreshToken) {
    throw ApiError.unauthorized('Invalid refresh token — please login again');
  }

  const newAccessToken = generateAccessToken(user);
  const newRefreshToken = generateRefreshToken(user);

  user.refreshToken = newRefreshToken;
  await user.save();

  return {
    accessToken: newAccessToken,
    refreshToken: newRefreshToken,
  };
};

/**
 * Logout — invalidate the refresh token.
 */
const logout = async (userId) => {
  await User.findByIdAndUpdate(userId, { refreshToken: null });
  logger.info(`User logged out: ${userId}`);
};

/**
 * Get user profile.
 */
const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
};

/**
 * Update user profile.
 */
const updateProfile = async (userId, updates) => {
  const user = await User.findByIdAndUpdate(userId, updates, {
    new: true,
    runValidators: true,
  });
  if (!user) {
    throw ApiError.notFound('User not found');
  }
  return user;
};

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  getProfile,
  updateProfile,
};
