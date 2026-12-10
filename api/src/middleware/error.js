import { pino } from 'pino';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export const logger = pino({
  level: env.nodeEnv === 'production' ? 'info' : 'debug'
});

export function notFound(req, _res, next) {
  next(new ApiError('المسار غير موجود', 404, 'NOT_FOUND'));
}

export function errorHandler(err, req, res, _next) {
  if (res.headersSent) return;
  let status = err.statusCode || 500;
  let code = err.code || 'INTERNAL';
  let message = err.message || 'حدث خطأ غير متوقع';
  let details = err.details;

  if (err.name === 'ZodError') {
    status = 422;
    code = 'VALIDATION';
    details = err.issues?.map((i) => ({ path: i.path?.join('.'), message: i.message }));
    message = 'بيانات غير صالحة';
  }
  if (err.name === 'ValidationError' && err.errors) {
    status = 422;
    code = 'VALIDATION';
    message = 'بيانات غير صالحة';
    details = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message || e.properties?.message }));
  }
  if (err.name === 'CastError') {
    status = 400;
    code = 'BAD_REQUEST';
    message = 'معرّف غير صالح';
  }
  if (err.code === 11000) {
    status = 409;
    code = 'DUPLICATE';
    message = 'القيمة موجودة مسبقاً';
  }

  if (status >= 500) logger.error({ err }, 'unhandled error');
  else logger.warn({ status, code, message }, 'request error');

  res.status(status).json({ error: { code, message, ...(details ? { details } : {}) } });
}
