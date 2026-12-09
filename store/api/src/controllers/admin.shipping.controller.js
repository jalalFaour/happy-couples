import { ShippingCompany } from '../models/ShippingCompany.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';

export const list = asyncHandler(async (_req, res) => {
  const items = await ShippingCompany.find().sort({ name: 1 }).lean();
  return send(res, { items, total: items.length });
});

export const create = asyncHandler(async (req, res) => {
  const item = await ShippingCompany.create(req.body);
  return send(res, { item: item.toObject() }, 201);
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await ShippingCompany.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  if (!item) throw Errors.NOT_FOUND('شركة الشحن غير موجودة');
  return send(res, { item: item.toObject() });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await ShippingCompany.findById(id);
  if (!item) throw Errors.NOT_FOUND('شركة الشحن غير موجودة');
  await item.deleteOne();
  return send(res, { ok: true });
});
