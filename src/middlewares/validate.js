// src/middlewares/validate.js

export const validateSchema = (
  schema,
  property = 'body'
) => {
  return (req, res, next) => {
    if (
      !schema ||
      typeof schema.validate !== 'function'
    ) {
      const error = new Error(
        'Invalid validation schema'
      );

      error.status = 500;
      error.code = 'INTERNAL_SERVER_ERROR';

      return next(error);
    }

    const data =
      req[property] ?? {};

    const {
      error,
      value,
    } = schema.validate(
      data,
      {
        abortEarly: false,
        stripUnknown: true,
        convert: true,
      }
    );

    if (error) {
      const validationError =
        new Error(
          'Validation error'
        );

      validationError.status = 400;
      validationError.code =
        'VALIDATION_ERROR';

      validationError.details = {};

      for (
        const detail of error.details
      ) {
        const field =
          detail.path.join('.') ||
          property;

        if (
          !validationError
            .details[field]
        ) {
          validationError.details[field] =
            [];
        }

        validationError
          .details[field]
          .push(
            detail.message
          );
      }

      return next(
        validationError
      );
    }

    /*
     * req.query may be implemented as
     * a getter depending on Express,
     * so mutate it instead of replacing it.
     */
    if (property === 'query') {
      if (
        req.query &&
        typeof req.query === 'object'
      ) {
        Object.assign(
          req.query,
          value ?? {}
        );
      }

      return next();
    }

    /*
     * body and params can safely use
     * the validated/normalized value.
     */
    req[property] =
      value ?? {};

    return next();
  };
};