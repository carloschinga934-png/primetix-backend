/**
 * Application error with an explicit HTTP status.
 */
export class AppError extends Error {
  constructor(
    message,
    statusCode = 500,
    code = null,
    details = null
  ) {
    super(message);

    this.name = 'AppError';
    this.status = statusCode;
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;

    Error.captureStackTrace(
      this,
      this.constructor
    );
  }
}