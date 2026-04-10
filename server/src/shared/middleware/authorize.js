const ApiError = require('../utils/ApiError');

/**
 * Role-based access control middleware.
 * Usage: authorize('admin', 'restaurant') — only these roles can access the route.
 *
 * Must be used AFTER the `authenticate` middleware so that req.user exists.
 *
 * @param  {...string} roles - Allowed roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(`Role '${req.user.role}' is not authorized to access this resource`)
      );
    }

    next();
  };
};

module.exports = authorize;
