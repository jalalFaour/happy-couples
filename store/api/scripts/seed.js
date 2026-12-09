import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Admin } from '../src/models/Admin.js';
import { Settings } from '../src/models/Settings.js';
import { Category } from '../src/models/Category.js';
import { ColorPreset } from '../src/models/ColorPreset.js';
import { SizePreset } from '../src/models/SizePreset.js';
import { Product } from '../src/models/Product.js';
import { Banner } from '../src/models/Banner.js';
import { slugify, uniqueSlug } from '../src/utils/slug.js';

const img = (seed, w = 800, h = 1000) => ({
  publicId: `demo/${seed}`,
  url: `https://picsum.photos/seed/${seed}/${w}/${h}`,
  width: w,
  height: h,
  blurDataUrl: ''
});

async function seed() {
  await connectDB();

  const existingAdmin = await Admin.findOne({ email: env.adminEmail.toLowerCase() });
  if (!existingAdmin) {
    await Admin.create({ email: env.adminEmail.toLowerCase(), passwordHash: await bcrypt.hash(env.adminPassword, 10) });
    console.log('✔ Admin created:', env.adminEmail);
  }

  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({
      usdToSypRate: 15000,
      displayCurrency: 'SYP',
      whatsappNumber: '963900000000',
      storeName: 'هابي كوبلز',
      bestSellerMode: 'auto',
      bestSellerLimit: 8,
      cartExpiryDays: 5
    });
    console.log('✔ Settings created');
  }

  const catNames = ['أطقم نوم', 'لانجري', 'قمصان نوم', 'بيجامات', 'روب', 'إكسسوارات'];
  const catSlugs = new Set((await Category.find().select('slug').lean()).map((c) => c.slug));
  const categories = [];
  for (let i = 0; i < catNames.length; i++) {
    let cat = await Category.findOne({ name: catNames[i] });
    if (!cat) {
      cat = await Category.create({ name: catNames[i], slug: uniqueSlug(catNames[i], catSlugs), sortOrder: i, isActive: true });
      catSlugs.add(cat.slug);
      console.log('✔ Category:', cat.name);
    }
    categories.push(cat);
  }

  const colors = [
    ['وردي', '#E58BA6'],
    ['أسود', '#1F1B1D'],
    ['أبيض', '#FFFFFF'],
    ['أحمر', '#D95C6F'],
    ['بيج', '#E7D4C0'],
    ['كحلي', '#2C3A5C']
  ];
  for (const [name, hex] of colors) {
    if (!(await ColorPreset.findOne({ name }))) {
      await ColorPreset.create({ name, hex });
      console.log('✔ Color preset:', name);
    }
  }

  const sizes = ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'];
  for (let i = 0; i < sizes.length; i++) {
    if (!(await SizePreset.findOne({ label: sizes[i] }))) {
      await SizePreset.create({ label: sizes[i], sortOrder: i });
      console.log('✔ Size preset:', sizes[i]);
    }
  }

  const productCount = await Product.countDocuments();
  if (productCount === 0) {
    const existingSlugs = new Set();
    const mk = async (name, category, price, opts = {}) => {
      const slug = uniqueSlug(name, existingSlugs);
      existingSlugs.add(slug);
      const product = new Product({
        name,
        slug,
        description: opts.description || 'منتج أنيق ومريح من تشكيلة هابي كوبلز.',
        categoryId: category._id,
        priceUSD: price,
        compareAtPriceUSD: opts.compareAt || null,
        images: [img(slugify(name))],
        hasVariants: Boolean(opts.variants),
        stock: opts.stock ?? 20,
        variants: opts.variants || [],
        isActive: true,
        stats: { views: opts.views || 0, addToCart: opts.addToCart || 0, sold: opts.sold || 0 }
      });
      product.computeTotalStock();
      await product.save();
      return product;
    };

    await mk('طقم نوم دانتيل وردي', categories[0], 18, {
      compareAt: 25,
      variants: [
        { colorName: 'وردي', colorHex: '#E58BA6', images: [img('wardy')], sizes: [{ size: 'S', stock: 6 }, { size: 'M', stock: 8 }, { size: 'L', stock: 4 }] },
        { colorName: 'أسود', colorHex: '#1F1B1D', images: [img('aswad')], sizes: [{ size: 'S', stock: 3 }, { size: 'M', stock: 0 }, { size: 'L', stock: 5 }] }
      ]
    });
    await mk('قميص نوم ساتان', categories[2], 22, {
      variants: [{ colorName: 'أحمر', colorHex: '#D95C6F', images: [img('ahmar')], sizes: [{ size: 'M', stock: 10 }, { size: 'L', stock: 7 }] }]
    });
    await mk('بيجامة قطن مريحة', categories[3], 15, { stock: 30, sold: 12, views: 120, addToCart: 40 });
    await mk('روب حرير بيج', categories[4], 28, { compareAt: 35, stock: 0 });
    await mk('طقم لانجري كحلي', categories[1], 26, {
      variants: [{ colorName: 'كحلي', colorHex: '#2C3A5C', images: [img('kahli')], sizes: [{ size: 'Free Size', stock: 9 }] }]
    });
    await mk('طقم نوم زهور', categories[0], 19, { stock: 15, sold: 8, views: 90, addToCart: 20 });
    await mk('قميص نوم قصير', categories[2], 14, { stock: 22 });
    await mk('طقم بيبي دول وردي', categories[1], 24, {
      variants: [
        { colorName: 'وردي', colorHex: '#E58BA6', images: [img('babydoll')], sizes: [{ size: 'S', stock: 5 }, { size: 'M', stock: 6 }] },
        { colorName: 'أبيض', colorHex: '#FFFFFF', images: [img('bayda')], sizes: [{ size: 'S', stock: 0 }, { size: 'M', stock: 4 }] }
      ]
    });
    console.log('✔ 8 demo products created');
  }

  const bannerCount = await Banner.countDocuments();
  if (bannerCount === 0) {
    await Banner.create([
      { image: { publicId: 'banner1', url: 'https://picsum.photos/seed/banner1/1200/400', width: 1200, height: 400 }, alt: 'تشكيلة جديدة', linkPath: '/', sortOrder: 0, isActive: true },
      { image: { publicId: 'banner2', url: 'https://picsum.photos/seed/banner2/1200/400', width: 1200, height: 400 }, alt: 'خصومات خاصة', linkPath: '/', sortOrder: 1, isActive: true }
    ]);
    console.log('✔ Banners created');
  }

  await disconnectDB();
  console.log('✅ Seed complete');
}

seed().catch(async (err) => {
  console.error(err);
  await disconnectDB();
  process.exit(1);
});
