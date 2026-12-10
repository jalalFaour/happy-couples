import { DailyStat } from '../models/DailyStat.js';
import { VisitorDay } from '../models/VisitorDay.js';
import { Product } from '../models/Product.js';

const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|whatsapp|telegrambot|twitterbot|linkedinbot|pinterest|headless|preview/i;

export function isBot(userAgent) {
  return !userAgent || BOT_RE.test(userAgent);
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}

const EVENT_FIELDS = { visit: 'visits', product_view: 'productViews', add_to_cart: 'addToCart' };

export async function trackEvents({ visitorId, events, userAgent, isAdmin }) {
  if (isAdmin || isBot(userAgent)) return { skipped: true };
  if (!visitorId || !Array.isArray(events) || !events.length) return { skipped: true };

  const date = today();
  const inc = {};
  for (const ev of events) {
    const field = EVENT_FIELDS[ev.type];
    if (field) inc[field] = (inc[field] || 0) + 1;
  }

  if (Object.keys(inc).length) {
    await DailyStat.updateOne({ date }, { $inc: inc, $setOnInsert: { date } }, { upsert: true });
  }

  const isNew = await recordUniqueVisitor(date, visitorId);
  if (isNew) {
    await DailyStat.updateOne({ date }, { $inc: { uniqueVisitors: 1 }, $setOnInsert: { date } }, { upsert: true });
  }

  for (const ev of events) {
    if (!ev.productId) continue;
    if (ev.type === 'product_view') {
      await Product.updateOne({ _id: ev.productId }, { $inc: { 'stats.views': 1 } });
    } else if (ev.type === 'add_to_cart') {
      await Product.updateOne({ _id: ev.productId }, { $inc: { 'stats.addToCart': 1 } });
    }
  }

  return { skipped: false };
}

async function recordUniqueVisitor(date, visitorId) {
  try {
    await VisitorDay.create({ date, visitorId });
    return true;
  } catch (err) {
    if (err?.code === 11000) return false;
    throw err;
  }
}

export async function analyticsOverview(rangeDays) {
  const sinceDate = new Date(Date.now() - rangeDays * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const stats = await DailyStat.find({ date: { $gte: sinceDate } }).sort({ date: 1 }).lean();

  const series = stats.map((s) => ({ date: s.date, visits: s.visits, uniqueVisitors: s.uniqueVisitors, productViews: s.productViews, addToCart: s.addToCart }));
  const totals = stats.reduce((acc, s) => {
    acc.visits += s.visits;
    acc.uniqueVisitors += s.uniqueVisitors;
    acc.productViews += s.productViews;
    acc.addToCart += s.addToCart;
    return acc;
  }, { visits: 0, uniqueVisitors: 0, productViews: 0, addToCart: 0 });

  const topViewed = await Product.find({ isActive: true }).sort({ 'stats.views': -1 }).limit(5).select('name slug images stats').lean();
  const topAdded = await Product.find({ isActive: true }).sort({ 'stats.addToCart': -1 }).limit(5).select('name slug images stats').lean();
  const topSold = await Product.find({ isActive: true }).sort({ 'stats.sold': -1 }).limit(5).select('name slug images stats').lean();
  const lowStock = await Product.find({ isActive: true, totalStock: { $lte: 3 } }).sort({ totalStock: 1 }).limit(20).select('name slug totalStock images').lean();

  return { series, totals, topViewed, topAdded, topSold, lowStock };
}
