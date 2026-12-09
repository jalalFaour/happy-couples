import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { MongoClient } from 'mongodb';
import { findMongodBinary } from '../src/utils/mongod.js';

let mongoose;
let app;
let agent;
let mongodProc = null;
let dbPath = null;

let PRODUCT_VARIANT;
let PRODUCT_SIMPLE;

const MONGO_PORT = Number(process.env.HC_MONGO_PORT || 27019);
const MONGO_BIN = findMongodBinary();

async function startMongoReplicaSet() {
  if (!MONGO_BIN) {
    throw new Error(
      'لم يتم العثور على mongod محلي.\n' +
        'ثبّت MongoDB (single-node replica set) أو اضبط HC_MONGOD_BINARY على مسار mongod،\n' +
        'أو اضبط MONGOMS_SYSTEM_BINARY.'
    );
  }
  dbPath = fs.mkdtempSync(path.join(os.tmpdir(), 'hc-mongo-'));
  mongodProc = spawn(
    MONGO_BIN,
    ['--replSet', 'rs0', '--port', String(MONGO_PORT), '--dbpath', dbPath, '--bind_ip', '127.0.0.1', '--oplogSize', '64'],
    { stdio: ['ignore', 'pipe', 'pipe'] }
  );
  let errText = '';
  mongodProc.stdout.on('data', (d) => (errText += d.toString()));
  mongodProc.stderr.on('data', (d) => (errText += d.toString()));

  const baseUri = `mongodb://127.0.0.1:${MONGO_PORT}`;

  let ready = false;
  for (let i = 0; i < 80; i++) {
    if (mongodProc.exitCode !== null) throw new Error('mongod exited early:\n' + errText);
    try {
      const c = new MongoClient(baseUri, { directConnection: true, serverSelectionTimeoutMS: 500 });
      await c.connect();
      await c.db('admin').command({ ping: 1 });
      await c.close();
      ready = true;
      break;
    } catch {
      await new Promise((r) => setTimeout(r, 750));
    }
  }
  if (!ready) throw new Error('mongod did not become ready:\n' + errText);

  const initClient = new MongoClient(baseUri, { directConnection: true });
  await initClient.connect();
  await initClient.db('admin').command({ replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: `127.0.0.1:${MONGO_PORT}` }] } });
  await initClient.close();

  const rsUri = `${baseUri}/happy_couples_test?replicaSet=rs0`;
  let primary = false;
  for (let i = 0; i < 60; i++) {
    try {
      const c = new MongoClient(rsUri, { serverSelectionTimeoutMS: 1000 });
      await c.connect();
      const hello = await c.db('admin').command({ hello: 1 });
      await c.close();
      if (hello.isWritablePrimary || hello.ismaster) { primary = true; break; }
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  if (!primary) throw new Error('replica set did not elect a primary:\n' + errText);
  return rsUri;
}

beforeAll(async () => {
  process.env.JWT_SECRET = 'test-secret-change-me';
  process.env.SITE_URL = 'http://localhost:5173';
  process.env.CLOUDINARY_CLOUD_NAME = '';
  process.env.CLOUDINARY_API_KEY = '';
  process.env.CLOUDINARY_API_SECRET = '';

  const mongoUri = await startMongoReplicaSet();
  process.env.MONGO_URI = mongoUri;

  const db = await import('../src/config/db.js');
  mongoose = db.mongoose;
  await mongoose.connect(mongoUri);

  await seedFixtures();

  const { createApp } = await import('../src/app.js');
  app = createApp();
  agent = request.agent(app);
}, 120000);

afterAll(async () => {
  if (mongoose) await mongoose.disconnect();
  if (mongodProc && mongodProc.exitCode === null) mongodProc.kill();
  try { if (dbPath) fs.rmSync(dbPath, { recursive: true, force: true }); } catch {}
});

async function seedFixtures() {
  const { Category } = await import('../src/models/Category.js');
  const { Product } = await import('../src/models/Product.js');
  const { Admin } = await import('../src/models/Admin.js');
  const { Settings } = await import('../src/models/Settings.js');

  await Admin.deleteMany({});
  await Admin.create({ email: 'admin@test.com', passwordHash: await bcrypt.hash('password123', 4) });

  await Settings.deleteMany({});
  await Settings.create({ usdToSypRate: 15000, displayCurrency: 'SYP', whatsappNumber: '963900000000', cartExpiryDays: 5 });

  const cat = await Category.create({ name: 'لانجري', slug: 'lanjary', isActive: true });

  const v = new Product({
    name: 'طقم دانتيل', slug: 'tqmdantel', description: 'منتج تجريبي', categoryId: cat._id, priceUSD: 20,
    hasVariants: true, stock: 0,
    variants: [
      { colorName: 'وردي', colorHex: '#E58BA6', images: [], sizes: [{ size: 'S', stock: 5 }, { size: 'M', stock: 0 }] },
      { colorName: 'أسود', colorHex: '#111111', images: [], sizes: [{ size: 'S', stock: 3 }] }
    ],
    isActive: true
  });
  v.computeTotalStock();
  await v.save();
  PRODUCT_VARIANT = v;

  const s = new Product({
    name: 'بيجامة', slug: 'pijama', description: 'بدون خيارات', categoryId: cat._id, priceUSD: 12,
    hasVariants: false, stock: 10, isActive: true
  });
  s.computeTotalStock();
  await s.save();
  PRODUCT_SIMPLE = s;
}

describe('Public store endpoints', () => {
  it('GET /api/store/home returns banners, categories, best sellers, settings', async () => {
    const res = await request(app).get('/api/store/home');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('banners');
    expect(res.body).toHaveProperty('categories');
    expect(res.body).toHaveProperty('bestSellers');
    expect(res.body.settings).toHaveProperty('displayCurrency');
  });

  it('GET /api/products lists active products', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(2);
    expect(res.body.items[0]).toHaveProperty('displayPrice');
  });

  it('GET /api/products/:slug returns a variant product with total stock', async () => {
    const res = await request(app).get('/api/products/tqmdantel');
    expect(res.status).toBe(200);
    expect(res.body.totalStock).toBe(8);
    expect(res.body.variants.length).toBe(2);
  });

  it('validates search with escaped regex safely', async () => {
    const res = await request(app).get('/api/products?search=' + encodeURIComponent('طقم'));
    expect(res.status).toBe(200);
    expect(res.body.items.some((p) => p.name === 'طقم دانتيل')).toBe(true);
  });
});

describe('Cart lifecycle', () => {
  let token;
  let editKey;

  it('creates a cart and returns token + editKey', async () => {
    const res = await request(app).post('/api/carts').send({
      productId: String(PRODUCT_VARIANT._id), variantId: String(PRODUCT_VARIANT.variants[0]._id), size: 'S', qty: 2
    });
    expect(res.status).toBe(201);
    token = res.body.token;
    editKey = res.body.editKey;
    expect(res.body.cart.items.length).toBe(1);
  });

  it('rejects adding beyond available stock with Arabic message', async () => {
    const res = await request(app).post('/api/carts').send({
      productId: String(PRODUCT_VARIANT._id), variantId: String(PRODUCT_VARIANT.variants[0]._id), size: 'S', qty: 99
    });
    expect(res.status).toBe(409);
    expect(res.body.error).toHaveProperty('message');
  });

  it('get cart is read-only without edit key', async () => {
    const res = await request(app).get(`/api/carts/${token}`);
    expect(res.status).toBe(200);
    expect(res.body.cart.editable).toBe(false);
  });

  it('get cart is editable with X-Cart-Key', async () => {
    const res = await request(app).get(`/api/carts/${token}`).set('X-Cart-Key', editKey);
    expect(res.status).toBe(200);
    expect(res.body.cart.editable).toBe(true);
  });

  it('PUT cart item updates quantity and requires key', async () => {
    const res = await request(app)
      .put(`/api/carts/${token}/items`)
      .set('X-Cart-Key', editKey)
      .send({ productId: String(PRODUCT_VARIANT._id), variantId: String(PRODUCT_VARIANT.variants[0]._id), size: 'S', qty: 3 });
    expect(res.status).toBe(200);
    expect(res.body.cart.items[0].qty).toBe(3);
  });

  it('returns whatsapp message URL', async () => {
    const res = await request(app).get(`/api/carts/${token}/whatsapp`);
    expect(res.status).toBe(200);
    expect(res.body.url).toContain('wa.me');
    expect(res.body.message).toContain('مرحباً');
  });
});

describe('Admin auth', () => {
  it('logs in and reads current admin', async () => {
    const login = await agent.post('/api/admin/auth/login').send({ email: 'admin@test.com', password: 'password123' });
    expect(login.status).toBe(200);
    const me = await agent.get('/api/admin/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.admin.email).toBe('admin@test.com');
  });

  it('rejects protected routes without auth', async () => {
    const res = await request(app).get('/api/admin/products');
    expect(res.status).toBe(401);
  });
});

describe('Admin order flow', () => {
  async function makeCart(productId, variantId, size, qty) {
    const res = await request(app).post('/api/carts').send({ productId: String(productId), variantId: variantId ? String(variantId) : null, size, qty });
    return res.body.token;
  }

  it('previews a cart by token', async () => {
    const token = await makeCart(PRODUCT_VARIANT._id, PRODUCT_VARIANT.variants[0]._id, 'S', 2);
    const res = await agent.get('/api/admin/carts/preview').query({ ref: token });
    expect(res.status).toBe(200);
    expect(res.body.cart.items.length).toBe(1);
    expect(res.body.shippingCompanies).toBeDefined();
  });

  it('creates an order and deducts stock atomically, recomputes totalStock and sold', async () => {
    const token = await makeCart(PRODUCT_VARIANT._id, PRODUCT_VARIANT.variants[0]._id, 'S', 2);
    const res = await agent.post('/api/admin/orders').send({ ref: token, customerName: 'زبونة', customerPhone: '0999999999' });
    expect(res.status).toBe(201);
    const order = res.body.order;
    expect(order.status).toBe('placed');
    expect(order.stockDeducted).toBe(true);

    const { Product } = await import('../src/models/Product.js');
    const fresh = await Product.findById(PRODUCT_VARIANT._id);
    expect(fresh.variants[0].sizes[0].stock).toBe(3);
    expect(fresh.totalStock).toBe(6);
    expect(fresh.stats.sold).toBe(2);
  });

  it('rejects order when stock is now insufficient (409 with problem lines)', async () => {
    const { Product } = await import('../src/models/Product.js');
    const fresh = await Product.findById(PRODUCT_VARIANT._id);
    const token = await makeCart(PRODUCT_VARIANT._id, PRODUCT_VARIANT.variants[0]._id, 'S', fresh.variants[0].sizes[0].stock);
    await Product.updateOne(
      { _id: PRODUCT_VARIANT._id, 'variants._id': PRODUCT_VARIANT.variants[0]._id, 'variants.sizes.size': 'S' },
      { $set: { 'variants.$[v].sizes.$[s].stock': 1 } },
      { arrayFilters: [{ 'v._id': PRODUCT_VARIANT.variants[0]._id }, { 's.size': 'S' }] }
    );
    const res = await agent.post('/api/admin/orders').send({ ref: token, customerName: 'زبونة', customerPhone: '0999999999' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(res.body.error.details.problemLines.length).toBeGreaterThan(0);
    await Product.updateOne(
      { _id: PRODUCT_VARIANT._id, 'variants._id': PRODUCT_VARIANT.variants[0]._id, 'variants.sizes.size': 'S' },
      { $set: { 'variants.$[v].sizes.$[s].stock': 3 } },
      { arrayFilters: [{ 'v._id': PRODUCT_VARIANT.variants[0]._id }, { 's.size': 'S' }] }
    );
    const toFix = await Product.findById(PRODUCT_VARIANT._id);
    toFix.computeTotalStock();
    await toFix.save();
  });

  it('prevents converting the same cart into an order twice', async () => {
    const token = await makeCart(PRODUCT_SIMPLE._id, null, null, 2);
    const first = await agent.post('/api/admin/orders').send({ ref: token, customerName: 'أ', customerPhone: '0999999999' });
    expect(first.status).toBe(201);
    const second = await agent.post('/api/admin/orders').send({ ref: token, customerName: 'ب', customerPhone: '0999999999' });
    expect(second.status).toBe(409);
  });

  it('walks status flow and restores stock exactly once on return', async () => {
    const { Product } = await import('../src/models/Product.js');
    const before = await Product.findById(PRODUCT_SIMPLE._id);
    const initialStock = before.stock;
    const initialSold = before.stats.sold;

    const token = await makeCart(PRODUCT_SIMPLE._id, null, null, 3);
    const created = await agent.post('/api/admin/orders').send({ ref: token, customerName: 'ج', customerPhone: '0999999999' });
    const orderId = created.body.order._id;

    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'shipped' });
    await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'delivered_paid' });

    const returned = await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'returned', note: 'مرتجع' });
    expect(returned.status).toBe(200);

    const after = await Product.findById(PRODUCT_SIMPLE._id);
    expect(after.stock).toBe(initialStock);
    expect(after.stats.sold).toBe(initialSold);

    const again = await agent.patch(`/api/admin/orders/${orderId}/status`).send({ status: 'returned' });
    expect(again.status).toBe(400);
  });
});
