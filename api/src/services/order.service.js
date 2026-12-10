import { mongoose } from '../config/db.js';
import { Cart } from '../models/Cart.js';
import { Product } from '../models/Product.js';
import { Order } from '../models/Order.js';
import { ShippingCompany } from '../models/ShippingCompany.js';
import { getSettings } from '../models/Settings.js';
import { nextSequence } from '../models/Counter.js';
import { Errors } from '../utils/ApiError.js';
import { getAvailableStock, selectedImageUrl } from './product.service.js';
import { enrichCart } from './cart.service.js';

export function parseRef(ref) {
  const s = String(ref || '').trim();
  if (!s) return null;
  if (s.startsWith('http')) {
    const m = s.match(/\/cart\/([A-Za-z0-9_-]{15,})/);
    return m ? m[1] : null;
  }
  return s;
}

export async function previewCart(ref) {
  const token = parseRef(ref);
  if (!token) throw Errors.BAD_REQUEST('أدخل رمز السلة أو رابطها');
  const cart = await Cart.findOne({ token });
  if (!cart) throw Errors.NOT_FOUND('السلة غير موجودة');
  const settings = await getSettings();
  const enriched = await enrichCart(cart, settings);
  const shippingCompanies = await ShippingCompany.find({ isActive: true }).sort({ name: 1 }).lean();
  return { cart: enriched, shippingCompanies };
}

export async function createOrder({ ref, customerName, customerPhone, shippingCompanyId, notes, adjustments = [] }) {
  const token = parseRef(ref);
  if (!token) throw Errors.BAD_REQUEST('أدخل رمز السلة أو رابطها');
  const settings = await getSettings();

  const cart = await Cart.findOne({ token });
  if (!cart) throw Errors.NOT_FOUND('السلة غير موجودة');
  if (cart.status !== 'active') throw Errors.CONFLICT('هذه السلة تم تحويلها إلى طلب مسبقاً');

  const adjMap = new Map(adjustments.map((a) => [String(a.itemId), a.qty]));
  const products = await Product.find({ _id: { $in: cart.items.map((i) => i.productId) } }).lean();
  const byId = Object.fromEntries(products.map((p) => [String(p._id), p]));

  const lines = [];
  for (const item of cart.items) {
    const product = byId[String(item.productId)];
    const qty = adjMap.has(String(item._id)) ? adjMap.get(String(item._id)) : item.qty;
    if (qty <= 0) continue;

    if (!product || !product.isActive) {
      lines.push({ itemId: item._id, product: null, qty, available: 0, problem: true, productName: product?.name || 'منتج محذوف' });
      continue;
    }
    const available = getAvailableStock(product, { variantId: item.variantId, size: item.size });
    const variant = product.variants?.find((v) => String(v._id) === String(item.variantId));
    lines.push({
      itemId: item._id, product, variantId: item.variantId || null, size: item.size || null, qty, available,
      productName: product.name, colorName: variant?.colorName || null, colorHex: variant?.colorHex || null,
      imageUrl: selectedImageUrl(product, item.variantId), unitPriceUSD: product.priceUSD,
      problem: available < qty
    });
  }

  const problemLines = lines
    .filter((i) => i.problem)
    .map((i) => ({ itemId: String(i.itemId), productName: i.productName, requested: i.qty, available: i.available }));
  if (problemLines.length) {
    throw Errors.CONFLICT('الكمية المطلوبة أكبر من المتوفر لبعض المنتجات', 'INSUFFICIENT_STOCK', { problemLines });
  }

  let shippingSnapshot = { name: '', phone: '' };
  if (shippingCompanyId) {
    const sc = await ShippingCompany.findById(shippingCompanyId).lean();
    if (sc) shippingSnapshot = { name: sc.name, phone: sc.phone };
  }

  const session = await mongoose.startSession();
  let orderId = null;
  try {
    await session.withTransaction(async () => {
      const orderNumber = await nextSequence('order', session);

      for (const line of lines) {
        let res;
        if (line.product.hasVariants) {
          res = await Product.updateOne(
            { _id: line.product._id, 'variants._id': line.variantId, 'variants.sizes.size': line.size, 'variants.sizes.stock': { $gte: line.qty } },
            { $inc: { 'variants.$[v].sizes.$[s].stock': -line.qty } },
            { arrayFilters: [{ 'v._id': line.variantId }, { 's.size': line.size }], session }
          );
        } else {
          res = await Product.updateOne(
            { _id: line.product._id, stock: { $gte: line.qty } },
            { $inc: { stock: -line.qty } },
            { session }
          );
        }
        if (res.modifiedCount !== 1) throw new Error('STOCK_RACE');

        await Product.updateOne({ _id: line.product._id }, { $inc: { 'stats.sold': line.qty } }, { session });
        const fresh = await Product.findById(line.product._id).session(session);
        fresh.computeTotalStock();
        await fresh.save({ session });
      }

      const totalUSD = lines.reduce((sum, l) => sum + l.unitPriceUSD * l.qty, 0);
      const totalSYP = Math.round(totalUSD * settings.usdToSypRate);

      const [order] = await Order.create(
        [
          {
            orderNumber, cartId: cart._id, customerName, customerPhone,
            shippingCompanyId: shippingCompanyId || null, shippingCompanySnapshot: shippingSnapshot, notes: notes || '',
            items: lines.map((l) => ({ productId: l.product._id, variantId: l.variantId, productName: l.productName, colorName: l.colorName, colorHex: l.colorHex, size: l.size, qty: l.qty, unitPriceUSD: l.unitPriceUSD, imageUrl: l.imageUrl })),
            totalUSD, usdToSypRateAtOrder: settings.usdToSypRate, totalSYP,
            status: 'placed', stockDeducted: true, stockReverted: false,
            statusHistory: [{ status: 'placed', at: new Date() }]
          }
        ],
        { session }
      );
      orderId = order._id;

      const updated = await Cart.updateOne(
        { _id: cart._id, status: 'active' },
        { $set: { status: 'ordered', orderId: order._id } },
        { session }
      );
      if (updated.modifiedCount !== 1) throw new Error('CART_LOCKED');
    });
  } catch (err) {
    await session.endSession();
    if (err.message === 'STOCK_RACE') {
      throw Errors.CONFLICT('نفذت الكمية أثناء تأكيد الطلب، حاول مجدداً', 'INSUFFICIENT_STOCK');
    }
    if (err.message === 'CART_LOCKED') {
      throw Errors.CONFLICT('هذه السلة تم تحويلها إلى طلب بالفعل');
    }
    throw err;
  }
  await session.endSession();
  return Order.findById(orderId).lean();
}

export async function updateOrderStatus(orderId, status, note = '') {
  const order = await Order.findById(orderId);
  if (!order) throw Errors.NOT_FOUND('الطلب غير موجود');

  const allowed = allowedTransitions(order.status);
  if (!allowed.includes(status)) {
    throw Errors.BAD_REQUEST(`لا يمكن الانتقال من ${order.status} إلى ${status}`);
  }

  if (status === 'returned') {
    await revertStock(order);
  }

  order.status = status;
  order.statusHistory.push({ status, at: new Date(), note });
  await order.save();
  return order.toObject();
}

function allowedTransitions(current) {
  switch (current) {
    case 'placed': return ['shipped', 'returned'];
    case 'shipped': return ['delivered_paid', 'returned'];
    case 'delivered_paid': return ['returned'];
    case 'returned': return [];
    default: return [];
  }
}

async function revertStock(order) {
  const guarded = await Order.updateOne(
    { _id: order._id, stockDeducted: true, stockReverted: false },
    { $set: { stockReverted: true } }
  );
  if (guarded.modifiedCount !== 1) return;

  for (const item of order.items) {
    if (item.variantId) {
      await Product.updateOne(
        { _id: item.productId, 'variants._id': item.variantId, 'variants.sizes.size': item.size },
        { $inc: { 'variants.$[v].sizes.$[s].stock': item.qty } },
        { arrayFilters: [{ 'v._id': item.variantId }, { 's.size': item.size }] }
      );
    } else {
      await Product.updateOne({ _id: item.productId }, { $inc: { stock: item.qty } });
    }
    await Product.updateOne({ _id: item.productId }, { $inc: { 'stats.sold': -item.qty } });
    await Product.updateOne({ _id: item.productId, 'stats.sold': { $lt: 0 } }, { $set: { 'stats.sold': 0 } });
    const fresh = await Product.findById(item.productId);
    if (fresh) { fresh.computeTotalStock(); await fresh.save(); }
  }
}
