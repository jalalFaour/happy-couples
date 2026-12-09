import bycrypt from 'bcryptjs';
import { Admin } from '../models/Admin.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../config/jwt.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email: email.toLowerCase() });
  if (!admin || !(await bycrypt.compare(password, admin.passwordHash))) {
    throw Errors.UNAUTHORIZED('البريد الإلكتروني أو كلمة المرور غير صحيحة');
  }
  const token = signToken({ sub: admin._id.toString(), role: 'admin' });
  setAuthCookie(res, token);
  return send(res, { admin: { id: admin._id, email: admin.email } });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  return send(res, { ok: true });
});

export const me = asyncHandler(async (req, res) => {
  return send(res, { admin: req.admin });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const admin = await Admin.findById(req.admin._id);
  if (!admin || !(await bycrypt.compare(currentPassword, admin.passwordHash))) {
    throw Errors.UNAUTHORIZED('كلمة المرور الحالية غير صحيحة');
  }
  admin.passwordHash = await bycrypt.hash(newPassword, 10);
  await admin.save();
  return send(res, { ok: true });
});
