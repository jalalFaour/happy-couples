import { Order } from '../models/Order.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { analyticsOverview } from '../services/analytics.service.js';

const RANGE_DAYS = { '7d': 7, '30d': 30, '90d': 90 };

export const overview = asyncHandler(async (req, res) => {
  const range = req.query.range || '7d';
  const days = RANGE_DAYS[range] || 7;
  const analytics = await analyticsOverview(days);
  const ordersByStatus = await Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  return send(res, { ...analytics, ordersByStatus });
});
