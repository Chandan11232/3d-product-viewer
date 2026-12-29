import { ApiError } from '../utils/ApiError.js';

/**
 * Validates and coerces `req[source]` against a zod schema.
 * The parsed value is stored on `req.valid[source]` so handlers only ever see clean data.
 */
export const validate =
  (schema, source = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join('.') || source,
        message: issue.message,
      }));
      return next(ApiError.badRequest('Validation failed', details));
    }
    req.valid = { ...req.valid, [source]: result.data };
    return next();
  };
