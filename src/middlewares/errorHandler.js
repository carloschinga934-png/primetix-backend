/**
 * Global Express error handler.
 *
 * Returns every API error using the standard response format:
 *
 * {
 *   error: {
 *     code: "ERROR_CODE",
 *     message: "Human-readable message",
 *     details: {}
 *   }
 * }
 */
export function errorHandler(
  error,
  req,
  res,
  next
) {
  console.error(error);

  console.error({
    message: error.message,
    code: error.code,
    number: error.number,
    lineNumber: error.lineNumber,
    originalMessage:
      error.originalError?.message,
  });

  const status =
    Number.isInteger(error.status)
      ? error.status
      : Number.isInteger(
          error.statusCode
        )
      ? error.statusCode
      : 500;

  const defaultCodeByStatus = {
    400: 'VALIDATION_ERROR',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    410: 'GONE',
    422: 'BUSINESS_RULE_VIOLATION',
    429: 'RATE_LIMIT_EXCEEDED',
    500: 'INTERNAL_SERVER_ERROR',
  };

  const safeStatus =
    defaultCodeByStatus[status]
      ? status
      : 500;

  const response = {
    error: {
      code:
        error.code ??
        defaultCodeByStatus[
          safeStatus
        ] ??
        'INTERNAL_SERVER_ERROR',

      message:
        safeStatus === 500
          ? 'Internal server error'
          : error.message ||
            'Request failed',
    },
  };

  if (
    error.details &&
    typeof error.details === 'object'
  ) {
    response.error.details =
      error.details;
  }

  return res
    .status(safeStatus)
    .json(response);
}