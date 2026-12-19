/**
 * Wraps an asynchronous Express controller and forwards
 * rejected promises to the global error handler.
 */
export function catchAsync(handler) {
  return (req, res, next) => {
    Promise
      .resolve(handler(req, res, next))
      .catch(next);
  };
}