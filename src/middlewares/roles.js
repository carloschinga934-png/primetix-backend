export function allowRoles(...allowedRoles) {
  return (req, res, next) => {
    const userRole = req.user?.role;

    if (!userRole) {
      const error = new Error(
        'User role not found'
      );

      error.status = 401;
      error.code = 'UNAUTHORIZED';

      return next(error);
    }

    if (!allowedRoles.includes(userRole)) {
      const error = new Error(
        'Access denied'
      );

      error.status = 403;
      error.code = 'FORBIDDEN';

      return next(error);
    }

    return next();
  };
}