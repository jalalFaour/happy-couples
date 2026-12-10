import jwt from 'jsonwebtoken';
import { env } from './env.js';

export function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, env.jwtSecret, { expiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function setAuthCookie(res, token) {
  const maxAge = 7 * 24 * 60 * 60 * 1000;
  res.cookie('token', token, {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'lax',
    maxAge
  });
}

export function clearAuthCookie(res) {
  res.clearCookie('token');
}
