import { Banner } from '../models/Banner.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { invalidateHome } from '../services/home.service.js';

export const list = asyncHandler(async (_req, res) => {
  const items = await Banner.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
  return send(res, { items, total: items.length });
});

export const create = asyncHandler(async (req, res) => {
  const data = { ...req.body, startsAt: req.body.startsAt ? new Date(req.body.startsAt) : null, endsAt: req.body.endsAt ? new Date(req.body.endsAt) : null };
  const item = await Banner.create(data);
  invalidateHome();
  return send(res, { item: item.toObject() }, 201);
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const data = { ...req.body };
  delete data.startsAt;
  delete data.endsAt;
  if (req.body.startsAt !== undefined) data.startsAt = req.body.startsAt ? new Date(req.body.startsAt) : null;
  if (req.body.endsAt !== undefined) data.endsAt = req.body.endsAt ? new Date(req.body.endsAt) : null;
  const item = await Banner.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!item) throw Errors.NOT_FOUND('البانر غير موجود');
  invalidateHome();
  return send(res, { item: item.toObject() });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await Banner.findById(id);
  if (!item) throw Errors.NOT_FOUND('البانر غير موجود');
  await item.deleteOne();
  invalidateHome();
  return send(res, { ok: true });
});

export const reorder = asyncHandler(async (req, res) => {
  const { orderedIds } = req.body;
  const updates = orderedIds.map((id, idx) => Banner.updateOne({ _id: id }, { $set: { sortOrder: idx } }));
  await Promise.all(updates);
  invalidateHome();
  const items = await Banner.find().sort({ sortOrder: 1 }).lean();
  return send(res, { items, total: items.length });
});
