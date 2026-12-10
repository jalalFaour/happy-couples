import { Order } from '../models/Order.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send, sendList } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { previewCart, createOrder, updateOrderStatus } from '../services/order.service.js';

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const preview = asyncHandler(async (req, res) => {
  const { ref } = req.query;
  const result = await previewCart(ref);
  return send(res, result);
});

export const create = asyncHandler(async (req, res) => {
  const order = await createOrder(req.body);
  return send(res, { order }, 201);
});

export const list = asyncHandler(async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Math.min(Number(req.query.limit) || 20, 100);
  const { status, search, from, to } = req.query;

  const filter = {};
  if (status) filter.status = status;
  if (search) {
    const rx = { $regex: escapeRegex(search), $options: 'i' };
    filter.$or = [{ customerName: rx }, { customerPhone: rx }, { orderNumber: Number(search) || -1 }];
  }
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter)
  ]);
  return sendList(res, { items, page, limit, total, hasMore: page * limit < total });
});

export const get = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const order = await Order.findById(id).lean();
  if (!order) throw Errors.NOT_FOUND('الطلب غير موجود');
  return send(res, { order });
});

export const updateStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, note } = req.body;
  const order = await updateOrderStatus(id, status, note);
  return send(res, { order });
});
