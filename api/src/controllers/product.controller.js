import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { getSettings } from '../models/Settings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send, sendList } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { productCard, bestSellerIdSet, withDisplay } from '../services/product.service.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { priceUSD: 1 },
  price_desc: { priceUSD: -1 },
  bestselling: { 'stats.sold': -1 }
};

export const list = asyncHandler(async (req, res) => {
  const { page, limit, category, search, sort, inStock } = req.query;
  const settings = await getSettings();

  const filter = { isActive: true };
  if (inStock) filter.totalStock = { $gt: 0 };
  if (category) {
    const cat = await Category.findOne({ slug: category }).lean();
    if (cat) filter.categoryId = cat._id;
  }
  if (search) {
    filter.$or = [
      { name: { $regex: escapeRegex(search), $options: 'i' } },
      { description: { $regex: escapeRegex(search), $options: 'i' } }
    ];
  }

  const [items, total, bestSellerIds] = await Promise.all([
    Product.find(filter).sort(SORT_MAP[sort]).skip((page - 1) * limit).limit(limit).lean(),
    Product.countDocuments(filter),
    bestSellerIdSet(settings)
  ]);

  return sendList(res, { items: items.map((p) => productCard(p, settings, { bestSellerIds })), page, limit, total, hasMore: page * limit < total });
});

export const getBySlug = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const settings = await getSettings();
  const product = await Product.findOne({ slug, isActive: true }).lean();
  if (!product) throw Errors.NOT_FOUND('المنتج غير موجود');
  const enriched = withDisplay(product, settings);
  return send(res, { ...enriched, category: await Category.findById(product.categoryId).select('name slug').lean() });
});
