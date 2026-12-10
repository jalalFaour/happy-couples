import { Errors } from '../utils/ApiError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
    return next(Errors.VALIDATION('بيانات غير صالحة', details));
  }
  req[source] = result.data;
  next();
};
