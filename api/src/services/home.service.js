import { Banner } from '../models/Banner.js';
import { Category } from '../models/Category.js';
import { getSettings } from '../models/Settings.js';
import { cacheGet, cacheSet } from '../utils/cache.js';
import { bestSellers } from './product.service.js';

export function publicSettings(settings) {
  return {
    usdToSypRate: settings.usdToSypRate,
    displayCurrency: settings.displayCurrency,
    whatsappNumber: settings.whatsappNumber,
    storeName: settings.storeName
  };
}

function activeBannerFilter(now = new Date()) {
  return {
    isActive: true,
    $or: [
      { startsAt: null, endsAt: null },
      { startsAt: { $lte: now }, endsAt: { $gte: now } },
      { startsAt: { $lte: now }, endsAt: null },
      { startsAt: null, endsAt: { $gte: now } }
    ]
  };
}

export async function getHomePayload() {
  const cached = cacheGet('home');
  if (cached) return cached;

  const settings = await getSettings();
  const [banners, categories, sellers] = await Promise.all([
    Banner.find(activeBannerFilter()).sort({ sortOrder: 1, createdAt: -1 }).lean(),
    Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean(),
    bestSellers(settings, settings.bestSellerLimit)
  ]);

  const payload = {
    banners: banners.map((b) => ({ _id: b._id, image: b.image, alt: b.alt, linkPath: b.linkPath })),
    categories,
    bestSellers: sellers,
    settings: publicSettings(settings)
  };

  cacheSet('home', payload, 60 * 1000);
  return payload;
}

export function invalidateHome() {
  cacheSet('home', null, 0);
}

export async function getPublicCategories() {
  const cached = cacheGet('categories');
  if (cached) return cached;
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 }).lean();
  cacheSet('categories', categories, 60 * 1000);
  return categories;
}
