/**
 * Async handler to wrap async route functions and forward errors to Express.
 */
module.exports.asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
