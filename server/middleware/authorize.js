const ApiError = require('../utils/ApiError');

/**
 * Role-based authorization middleware
 * @param  {...string} roles - Allowed roles (e.g., 'admin', 'staff', 'customer')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('Authentication required.'));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(`Role '${req.user.role}' is not authorized for this action.`)
      );
    }

    next();
  };
};

module.exports = authorize;
