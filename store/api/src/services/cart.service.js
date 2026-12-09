import { Cart, newCartTokens } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { getSettings } from '../models/Settings.js';
import { Errors } from '../utils/ApiError.js';
import { getAvailableStock, selectedImageUrl } from './product.service.js';
import { env } from '../config/env.js';
import { toDisplayPrice } from '../utils/currency.js';

export async function ensureCart(token) {
  const cart = await Cart.findOne({ token });
  if (!cart) throw Errors.NOT_FOUND('السلة غير موجودة أو انتهت صلاحيتها');
  return cart;
}

export function isEditable(cart, editKey) {
  return cart.editKey === editKey;
}

function expiryDate(settings) {
  return new Date(Date.now() + (settings.cartExpiryDays || 5) * 24 * 60 * 60 * 1000);
}

export async function validateStock({ productId, variantId, size, qty }) {
  const product = await Product.findById(productId).lean();
  if (!product || !product.isActive) {
    throw Errors.CONFLICT('هذا المنتج غير متوفر حالياً', 'UNAVAILABLE', { productId });
  }
  const available = getAvailableStock(product, { variantId, size });
  if (available < qty) {
    throw Errors.CONFLICT(`الكمية المتوفرة ${available} فقط`, 'EXCEEDS_STOCK', {
      productId, variantId, size, available, requested: qty
    });
  }
  return product;
}

export async function createCart({ productId, variantId, size, qty } = {}) {
  const settings = await getSettings();
  const { token, editKey } = newCartTokens();
  const items = [];
  if (productId && qty > 0) {
    await validateStock({ productId, variantId, size, qty });
    items.push({ productId, variantId: variantId || null, size: size || null, qty });
  }
  const cart = await Cart.create({
    token, editKey, items, status: 'active', expiresAt: expiryDate(settings), lastActivityAt: new Date()
  });
  return { token, editKey, cart: await enrichCart(cart, settings) };
}

export async function enrichCart(cart, settings) {
  const productIds = cart.items.map((i) => i.productId);
  const products = await Product.find({ _id: { $in: productIds } }).lean();
  const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));

  const items = cart.items.map((item) => {
    const product = byId[String(item.productId)];
    if (!product || !product.isActive) {
      return {
        _id: item._id, productId: item.productId, variantId: item.variantId, size: item.size, qty: item.qty,
        isUnavailable: true, isOutOfStock: false, exceedsStock: false, unitPriceUSD: 0, lineTotal: 0
      };
    }
    const available = getAvailableStock(product, { variantId: item.variantId, size: item.size });
    const unitPriceUSD = product.priceUSD;
    const variant = product.variants?.find((v) => String(v._id) === String(item.variantId));
    return {
      _id: item._id, productId: product._id, variantId: item.variantId, size: item.size, qty: item.qty,
      productName: product.name, productSlug: product.slug,
      colorName: variant?.colorName || null, colorHex: variant?.colorHex || null,
      imageUrl: selectedImageUrl(product, item.variantId),
      unitPriceUSD, displayCurrency: settings.displayCurrency,
      lineTotal: unitPriceUSD * item.qty,
      lineTotalDisplay: toDisplayPrice(unitPriceUSD * item.qty, settings).displayPrice,
      available,
      isUnavailable: false, isOutOfStock: available === 0, exceedsStock: available < item.qty
    };
  });

  const totalUSD = items.reduce((sum, i) => sum + (i.isUnavailable ? 0 : i.unitPriceUSD * i.qty), 0);
  return {
    _id: cart._id, token: cart.token, status: cart.status, orderId: cart.orderId, expiresAt: cart.expiresAt,
    items, totalUSD,
    totalDisplay: toDisplayPrice(totalUSD, settings).displayPrice,
    displayCurrency: settings.displayCurrency,
    itemCount: items.reduce((s, i) => s + (i.isUnavailable ? 0 : i.qty), 0),
    hasBlockers: items.some((i) => i.isUnavailable || i.exceedsStock),
    editable: false,
    storeName: settings.storeName
  };
}

export async function upsertItem(token, editKey, { productId, variantId, size, qty }) {
  const settings = await getSettings();
  const cart = await ensureCart(token);
  if (cart.status !== 'active') throw Errors.CONFLICT('لا يمكن تعديل سلة تم تحويلها إلى طلب');
  if (!isEditable(cart, editKey)) throw Errors.FORBIDDEN('لا تملك صلاحية تعديل هذه السلة');

  const match = (i) => String(i.productId) === String(productId) && String(i.variantId) === String(variantId) && i.size === size;

  if (qty <= 0) {
    cart.items = cart.items.filter((i) => !match(i));
  } else {
    await validateStock({ productId, variantId, size, qty });
    const existing = cart.items.find(match);
    if (existing) existing.qty = qty;
    else cart.items.push({ productId, variantId: variantId || null, size: size || null, qty });
  }

  cart.expiresAt = expiryDate(settings);
  cart.lastActivityAt = new Date();
  await cart.save();
  return enrichCart(cart, settings);
}

export async function removeItem(token, editKey, itemId) {
  const settings = await getSettings();
  const cart = await ensureCart(token);
  if (cart.status !== 'active') throw Errors.CONFLICT('لا يمكن تعديل سلة تم تحويلها إلى طلب');
  if (!isEditable(cart, editKey)) throw Errors.FORBIDDEN('لا تملك صلاحية تعديل هذه السلة');

  cart.items = cart.items.filter((i) => String(i._id) !== String(itemId));
  cart.expiresAt = expiryDate(settings);
  cart.lastActivityAt = new Date();
  await cart.save();
  return enrichCart(cart, settings);
}

export async function buildWhatsappMessage(token) {
  const settings = await getSettings();
  const cart = await ensureCart(token);
  const enriched = await enrichCart(cart, settings);

  const lines = enriched.items.filter((i) => !i.isUnavailable).map((i, idx) => {
    const color = i.colorName ? ` — ${i.colorName}` : '';
    const size = i.size ? ` / ${i.size}` : '';
    return `${idx + 1}) ${i.productName}${color}${size} × ${i.qty} = ${i.lineTotalDisplay}`;
  }).join('\n');

  const message = `مرحباً 🌸 أرغب بطلب المنتجات التالية:\n\n${lines}\n\nالإجمالي: ${enriched.totalDisplay}\n\nرابط السلة: ${env.siteUrl}/cart/${enriched.token}`;
  const url = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`;
  return { url, message, whatsappNumber: settings.whatsappNumber };
}
