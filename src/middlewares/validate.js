import { AppError } from '../utils/apiResponse.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      next(
        new AppError(
          'Invalid request data',
          400,
          result.error.issues.map((issue) => ({
            path: issue.path.join('.'),
            message: issue.message,
          }))
        )
      );
      return;
    }
    if (source === 'body') req.body = result.data;
    next();
  };
}
