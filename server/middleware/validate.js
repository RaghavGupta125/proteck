const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Check express-validator results and throw if invalid
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((err) => err.msg);
    return next(ApiError.badRequest('Validation failed', messages));
  }
  next();
};

module.exports = validate;
