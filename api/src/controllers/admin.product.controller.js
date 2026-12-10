import { Product } from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send, sendList } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { uniqueSlug } from '../utils/slug.js';
import { invalidateHome } from '../services/home.service.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeVariants(variants = []) {
  return variants.map((v) => ({
    colorName: v.colorName || '',
    colorHex: v.colorHex || '#000000',
    images: v.images || [],
    sizes: (v.sizes || []).map((s) => ({ size: s.size || '', stock: Number(s.stock) || 0 }))
  }));
}

function normalizeProductBody(body) {
  const hasVariants = Boolean(body.hasVariants);
  const variants = hasVariants ? normalizeVariants(body.variants) : [];
  const stock = hasVariants ? 0 : Number(body.stock) || 0;
  return {
    name: body.name,
    description: body.description || '',
    categoryId: body.categoryId,
    priceUSD: Number(body.priceUSD) || 0,
    compareAtPriceUSD: body.compareAtPriceUSD != null ? Number(body.compareAtPriceUSD) : null,
    images: body.images || [],
    hasVariants,
    stock,
    variants,
    isActive: body.isActive !== undefined ? body.isActive : true,
    isPinnedBestSeller: body.isPinnedBestSeller !== undefined ? body.isPinnedBestSeller : false
  };
}

export const list = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const search = req.query.search || '';
  const categoryId = req.query.categoryId;

  const filter = {};
  if (categoryId) filter.categoryId = categoryId;
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };

  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter)
  ]);
  return sendList(res, { items, page, limit, total, hasMore: page * limit < total });
});

export const get = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id).lean();
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');
  return send(res, { item: product });
});

export const create = asyncHandler(async (req, res) => {
  const data = normalizeProductBody(req.body);
  const existing = new Set((await Product.find().select('slug').lean()).map((p) => p.slug));
  data.slug = uniqueSlug(data.name, existing);
  const product = new Product(data);
  if (!product.hasValidVariants()) {
    throw Errors.VALIDATION('يجب أن يحتوي المنتج ذو الخيارات على لون واحد على الأقل بمقاس واحد');
  }
  product.computeTotalStock();
  await product.save();
  invalidateHome();
  return send(res, { item: product.toObject() }, 201);
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');

  const data = normalizeProductBody(req.body);
  product.name = data.name;
  product.description = data.description;
  product.categoryId = data.categoryId;
  product.priceUSD = data.priceUSD;
  product.compareAtPriceUSD = data.compareAtPriceUSD;
  product.images = data.images;
  product.hasVariants = data.hasVariants;
  product.stock = data.stock;
  product.variants = data.variants;
  product.isActive = data.isActive;
  product.isPinnedBestSeller = data.isPinnedBestSeller;

  if (product.isModified('name')) {
    const existing = new Set((await Product.find({ _id: { $ne: id } }).select('slug').lean()).map((p) => p.slug));
    product.slug = uniqueSlug(product.name, existing);
  }

  if (!product.hasValidVariants()) {
    throw Errors.VALIDATION('يجب أن يحتوي المنتج ذو الخيارات على لون واحد على الأقل بمقاس واحد');
  }
  product.computeTotalStock();
  await product.save();
  invalidateHome();
  return send(res, { item: product.toObject() });
});

export const patchStock = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');
  if (product.hasVariants) throw Errors.BAD_REQUEST('هذا المنتج له خيارات، عدّل مخزون كل مقاس');
  product.stock = req.body.stock;
  product.computeTotalStock();
  await product.save();
  invalidateHome();
  return send(res, { item: product.toObject() });
});

export const patchPin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');
  product.isPinnedBestSeller = req.body.isPinnedBestSeller;
  await product.save();
  invalidateHome();
  return send(res, { item: product.toObject() });
});

export const patchActive = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');
  product.isActive = req.body.isActive;
  await product.save();
  invalidateHome();
  return send(res, { item: product.toObject() });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');
  await product.deleteOne();
  invalidateHome();
  return send(res, { ok: true });
});
