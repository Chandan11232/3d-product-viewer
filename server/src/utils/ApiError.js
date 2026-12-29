/**
 * Operational error with an HTTP status. Thrown from anywhere in the request
 * pipeline and converted to a JSON response by the error handler.
 */
export class ApiError extends Error {
  constructor(status, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }

  static badRequest(message, details) {
    return new ApiError(400, message, details);
  }

  static notFound(message = 'Resource not found') {
    return new ApiError(404, message);
  }

  static unprocessable(message, details) {
    return new ApiError(422, message, details);
  }
}
