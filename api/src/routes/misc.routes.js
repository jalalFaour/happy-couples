import { Router } from 'express';
import { Product } from '../models/Product.js';
import { Category } from '../models/Category.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import * as share from '../controllers/share.controller.js';

const router = Router();

router.get('/robots.txt', (_req, res) => {
  const body = `User-agent: *\nDisallow: /admin\nDisallow: /cart\n\nSitemap: ${env.siteUrl}/sitemap.xml\n`;
  res.type('text/plain').send(body);
});

router.get(
  '/sitemap.xml',
  asyncHandler(async (_req, res) => {
    const [products, categories] = await Promise.all([
      Product.find({ isActive: true }).select('slug updatedAt').lean(),
      Category.find({ isActive: true }).select('slug updatedAt').lean()
    ]);
    const urls = [
      { loc: `${env.siteUrl}/`, priority: '1.0' },
      ...products.map((p) => ({ loc: `${env.siteUrl}/p/${p.slug}`, priority: '0.8' })),
      ...categories.map((c) => ({ loc: `${env.siteUrl}/?category=${c.slug}`, priority: '0.6' }))
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u.loc}</loc><priority>${u.priority}</priority></url>`).join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  })
);

router.get('/share/p/:slug', share.productShare);

export default router;
