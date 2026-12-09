import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { signedParams } from '../config/cloudinary.js';

export const signature = asyncHandler(async (req, res) => {
  const entityType = String(req.query.entityType || 'product');
  const safeType = ['product', 'banner', 'category'].includes(entityType) ? entityType : 'product';
  const folder = `happy_couples/${safeType}`;
  return send(res, signedParams(folder));
});
