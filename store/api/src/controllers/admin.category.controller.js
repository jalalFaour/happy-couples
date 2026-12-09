import { Category } from '../models/Category.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { uniqueSlug } from '../utils/slug.js';
import { invalidateHome } from '../services/home.service.js';

export const list = asyncHandler(async (_req, res) => {
  const categories = await Category.find().sort({ sortOrder: 1, name: 1 }).lean();
  return send(res, { items: categories, total: categories.length });
});

export const create = asyncHandler(async (req, res) => {
  const existing = new Set((await Category.find().select('slug').lean()).map((c) => c.slug));
  const category = await Category.create({ ...req.body, slug: uniqueSlug(req.body.name, existing) });
  invalidateHome();
  return send(res, { item: category.toObject() }, 201);
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);
  if (!category) throw Errors.NOT_FOUND('القسم غير موجود');
  if (req.body.name && req.body.name !== category.name) {
    const existing = new Set((await Category.find({ _id: { $ne: id } }).select('slug').lean()).map((c) => c.slug));
    category.slug = uniqueSlug(req.body.name, existing);
    category.name = req.body.name;
  }
  if (req.body.image !== undefined) category.image = req.body.image;
  if (req.body.sortOrder !== undefined) category.sortOrder = req.body.sortOrder;
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive;
  await category.save();
  invalidateHome();
  return send(res, { item: category.toObject() });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const category = await Category.findById(id);
  if (!category) throw Errors.NOT_FOUND('القسم غير موجود');
  await category.deleteOne();
  invalidateHome();
  return send(res, { ok: true });
});
