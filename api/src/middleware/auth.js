import { verifyToken } from '../config/jwt.js';
import { Admin } from '../models/Admin.js';
import { Errors } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const requireAuth = asyncHandler(async (req, res, next) => {
  const token = req.cookies?.token;
  if (!token) throw Errors.UNAUTHORIZED('غير مصرح، سجّل الدخول أولاً');
  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw Errors.UNAUTHORIZED('انتهت الجلسة، سجّل الدخول مجدداً');
  }
  const admin = await Admin.findById(payload.sub).select('-passwordHash').lean();
  if (!admin) throw Errors.UNAUTHORIZED('الحساب غير موجود');
  req.admin = admin;
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  try {
    const token = req.cookies?.token;
    if (token) {
      const payload = verifyToken(token);
      const admin = await Admin.findById(payload.sub).select('_id').lean();
      req.isAdmin = Boolean(admin);
    }
  } catch {
    req.isAdmin = false;
  }
  next();
});
