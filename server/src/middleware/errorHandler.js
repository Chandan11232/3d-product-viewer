import mongoose from 'mongoose';
import multer from 'multer';
import { env, isTest } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
}

/** Translates known error types into a consistent `{ error: { message, details? } }` shape. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let error = err;

  if (err instanceof multer.MulterError) {
    error =
      err.code === 'LIMIT_FILE_SIZE'
        ? new ApiError(413, `File too large. Max size is ${Math.round(env.maxUploadBytes / 1024 / 1024)} MB.`)
        : ApiError.badRequest(`Upload error: ${err.message}`);
  } else if (err instanceof mongoose.Error.ValidationError) {
    error = ApiError.badRequest(
      'Validation failed',
      Object.values(err.errors).map((e) => ({ field: e.path, message: e.message })),
    );
  } else if (err instanceof mongoose.Error.CastError) {
    error = ApiError.badRequest(`Invalid value for "${err.path}"`);
  } else if (err?.type === 'entity.parse.failed') {
    error = ApiError.badRequest('Malformed JSON body');
  }

  const status = error instanceof ApiError ? error.status : 500;
  if (status >= 500 && !isTest) console.error(err);

  res.status(status).json({
    error: {
      message: status >= 500 ? 'Internal server error' : error.message,
      ...(error.details ? { details: error.details } : {}),
    },
  });
}
