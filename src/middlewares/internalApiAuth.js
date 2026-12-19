import crypto from 'crypto';

/**
 * Validates requests coming from
 * trusted Primetix server-side applications.
 *
 * Required header:
 *
 * x-primetix-internal-key
 */
export function internalApiAuth(
  req,
  res,
  next
) {
  try {
    const configuredSecret =
      process.env.PRIMETIX_INTERNAL_API_SECRET;

    if (!configuredSecret) {
      const error =
        new Error(
          'Internal API authentication is not configured.'
        );

      error.status = 500;
      error.code =
        'INTERNAL_API_SECRET_NOT_CONFIGURED';

      return next(error);
    }

    const receivedSecret =
      typeof req.headers[
        'x-primetix-internal-key'
      ] === 'string'
        ? req.headers[
            'x-primetix-internal-key'
          ].trim()
        : '';

    if (!receivedSecret) {
      const error =
        new Error(
          'Internal API authentication is required.'
        );

      error.status = 401;
      error.code =
        'INTERNAL_API_AUTH_REQUIRED';

      return next(error);
    }

    const expectedBuffer =
      Buffer.from(
        configuredSecret,
        'utf8'
      );

    const receivedBuffer =
      Buffer.from(
        receivedSecret,
        'utf8'
      );

    if (
      expectedBuffer.length !==
      receivedBuffer.length
    ) {
      const error =
        new Error(
          'Invalid internal API credentials.'
        );

      error.status = 401;
      error.code =
        'INVALID_INTERNAL_API_CREDENTIALS';

      return next(error);
    }

    const valid =
      crypto.timingSafeEqual(
        expectedBuffer,
        receivedBuffer
      );

    if (!valid) {
      const error =
        new Error(
          'Invalid internal API credentials.'
        );

      error.status = 401;
      error.code =
        'INVALID_INTERNAL_API_CREDENTIALS';

      return next(error);
    }

    return next();
  } catch (error) {
    return next(error);
  }
}