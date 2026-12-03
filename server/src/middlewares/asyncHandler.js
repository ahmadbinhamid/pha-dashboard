// middlewares/asyncHandler.js

module.exports = (fn) => (req, res, next) => {
  // NOTE: arrow wrapper only satisfies the lint any-check on next.
  Promise.resolve(fn(req, res, next)).catch((err) => next(err));
};
