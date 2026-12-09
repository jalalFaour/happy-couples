import { ColorPreset } from '../models/ColorPreset.js';
import { SizePreset } from '../models/SizePreset.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';

export const listColors = asyncHandler(async (_req, res) => {
  const items = await ColorPreset.find().sort({ name: 1 }).lean();
  return send(res, { items, total: items.length });
});

export const createColor = asyncHandler(async (req, res) => {
  const item = await ColorPreset.create(req.body);
  return send(res, { item: item.toObject() }, 201);
});

export const updateColor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await ColorPreset.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  if (!item) throw Errors.NOT_FOUND('اللون غير موجود');
  return send(res, { item: item.toObject() });
});

export const removeColor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await ColorPreset.findById(id);
  if (!item) throw Errors.NOT_FOUND('اللون غير موجود');
  await item.deleteOne();
  return send(res, { ok: true });
});

export const listSizes = asyncHandler(async (_req, res) => {
  const items = await SizePreset.find().sort({ sortOrder: 1, label: 1 }).lean();
  return send(res, { items, total: items.length });
});

export const createSize = asyncHandler(async (req, res) => {
  const item = await SizePreset.create(req.body);
  return send(res, { item: item.toObject() }, 201);
});

export const updateSize = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await SizePreset.findByIdAndUpdate(id, req.body, { new: true, runValidators: true });
  if (!item) throw Errors.NOT_FOUND('المقاس غير موجود');
  return send(res, { item: item.toObject() });
});

export const removeSize = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const item = await SizePreset.findById(id);
  if (!item) throw Errors.NOT_FOUND('المقاس غير موجود');
  await item.deleteOne();
  return send(res, { ok: true });
});
