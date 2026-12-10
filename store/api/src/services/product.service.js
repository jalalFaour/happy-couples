import { Product } from '../models/Product.js';
import { toDisplayPrice, discountPercent } from '../utils/currency.js';

export function getAvailableStock(product, { variantId, size } = {}) {
  if (!product) return 0;
  if (!product.hasVariants) return product.stock ?? 0;
  const variant = product.variants?.find((v) => String(v._id) === String(variantId));
  if (!variant) return 0;
  const sizeRow = variant.sizes?.find((s) => s.size === size);
  return sizeRow ? sizeRow.stock : 0;
}

export function selectedImageUrl(product, variantId) {
  const variant = product?.variants?.find((v) => String(v._id) === String(variantId));
  const first = (variant?.images?.length && variant.images[0].url) || (product?.images?.length && product.images[0].url) || '';
  return first;
}

export function withDisplay(product, settings) {
  const { displayPrice, displayCurrency } = toDisplayPrice(product.priceUSD, settings);
  const compareAt = product.compareAtPriceUSD ? toDisplayPrice(product.compareAtPriceUSD, settings).displayPrice : null;
  const discount = discountPercent(product.priceUSD, product.compareAtPriceUSD);
  return { ...product, displayPrice, displayCurrency, compareAtDisplayPrice: compareAt, discount };
}

export function productCard(product, settings, opts = {}) {
  const enriched = withDisplay(product, settings);
  const colors = product.hasVariants ? product.variants.map((v) => ({ id: v._id, name: v.colorName, hex: v.colorHex })) : [];
  const variants = product.hasVariants
    ? product.variants.map((v) => ({ _id: v._id, colorName: v.colorName, colorHex: v.colorHex, sizes: (v.sizes || []).map((s) => ({ size: s.size, stock: s.stock })) }))
    : [];
  const isBestSeller = Boolean(opts.isBestSeller || (opts.bestSellerIds && opts.bestSellerIds.has(String(product._id))));
  return {
    id: enriched._id,
    slug: enriched.slug,
    name: enriched.name,
    categoryId: enriched.categoryId,
    priceUSD: enriched.priceUSD,
    displayPrice: enriched.displayPrice,
    displayCurrency: enriched.displayCurrency,
    compareAtDisplayPrice: enriched.compareAtDisplayPrice,
    discount: enriched.discount,
    image: enriched.images?.[0]?.url || '',
    blurDataUrl: enriched.images?.[0]?.blurDataUrl || '',
    width: enriched.images?.[0]?.width || 0,
    height: enriched.images?.[0]?.height || 0,
    totalStock: enriched.totalStock,
    hasVariants: enriched.hasVariants,
    isActive: enriched.isActive,
    isBestSeller,
    isPinnedBestSeller: Boolean(enriched.isPinnedBestSeller),
    stock: enriched.hasVariants ? 0 : (enriched.stock ?? 0),
    colors,
    variants,
    stats: enriched.stats
  };
}

export async function bestSellerIdSet(settings) {
  const limit = settings.bestSellerLimit || 8;
  const filter = { isActive: true };
  const sort = settings.bestSellerMode === 'manual'
    ? { isPinnedBestSeller: -1, totalStock: -1, createdAt: -1 }
    : { 'stats.sold': -1, createdAt: -1 };
  if (settings.bestSellerMode === 'manual') filter.isPinnedBestSeller = true;
  const products = await Product.find(filter).sort(sort).limit(limit).select('_id').lean();
  return new Set(products.map((p) => String(p._id)));
}

export async function bestSellers(settings, limit = 8) {
  const sort = settings.bestSellerMode === 'manual'
    ? { isPinnedBestSeller: -1, totalStock: -1, createdAt: -1 }
    : { 'stats.sold': -1, createdAt: -1 };
  const filter = { isActive: true };
  if (settings.bestSellerMode === 'manual') filter.isPinnedBestSeller = true;
  const products = await Product.find(filter).sort(sort).limit(limit).lean();
  return products.map((p) => productCard(p, settings, { isBestSeller: true }));
}
