export class ApiError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL', details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const Errors = {
  BAD_REQUEST: (msg = 'طلب غير صالح', details) => new ApiError(msg, 400, 'BAD_REQUEST', details),
  UNAUTHORIZED: (msg = 'غير مصرح') => new ApiError(msg, 401, 'UNAUTHORIZED'),
  FORBIDDEN: (msg = 'ممنوع') => new ApiError(msg, 403, 'FORBIDDEN'),
  NOT_FOUND: (msg = 'غير موجود') => new ApiError(msg, 404, 'NOT_FOUND'),
  CONFLICT: (msg = 'تعارض', code = 'CONFLICT', details) => new ApiError(msg, 409, code, details),
  VALIDATION: (msg = 'بيانات غير صالحة', details) => new ApiError(msg, 422, 'VALIDATION', details),
  TOO_MANY: (msg = 'طلبات كثيرة، حاول لاحقاً') => new ApiError(msg, 429, 'TOO_MANY')
};
