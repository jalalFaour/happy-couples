import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { trackEvents } from '../services/analytics.service.js';

export const track = asyncHandler(async (req, res) => {
  const { visitorId, events } = req.body;
  const userAgent = req.headers['user-agent'] || '';
  const result = await trackEvents({ visitorId, events, userAgent, isAdmin: req.isAdmin });
  return send(res, result, 200);
});
