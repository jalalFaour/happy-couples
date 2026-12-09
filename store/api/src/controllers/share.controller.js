import { Product } from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { env } from '../config/env.js';

function ogImage(url) {
  if (!url) return '';
  const match = url.match(/upload\/(.+)$/);
  if (match) return url.replace(/upload\//, 'upload/w_1200,h_630,c_fill,f_jpg/');
  return url;
}

export const productShare = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const product = await Product.findOne({ slug, isActive: true }).lean();
  if (!product) {
    return res.status(404).send('<!doctype html><html lang="ar"><body><p>غير موجود</p></body></html>');
  }
  const title = product.name;
  const description = (product.description || '').slice(0, 200) || title;
  const image = ogImage(product.images?.[0]?.url || '');
  const url = `${env.siteUrl}/p/${slug}`;
  const html = `<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n<meta name="description" content="${description}">\n<meta property="og:type" content="product">\n<meta property="og:title" content="${title}">\n<meta property="og:description" content="${description}">\n<meta property="og:image" content="${image}">\n<meta property="og:url" content="${url}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${title}">\n<meta name="twitter:description" content="${description}">\n<meta name="twitter:image" content="${image}">\n<meta http-equiv="refresh" content="0; url=${url}">\n<link rel="canonical" href="${url}">\n<script>window.location.replace('${url}')<\/script>\n</head>\n<body><a href="${url}">${title}</a></body>\n</html>`;
  return res.status(200).type('html').send(html);
});
