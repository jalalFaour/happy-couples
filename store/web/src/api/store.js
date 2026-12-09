import { get, post, put, del } from './client.js';

export const storeApi = {
  home: () => get('/store/home'),
  publicSettings: () => get('/settings/public'),
  categories: () => get('/categories'),
  products: (params = {}) => {
    const q = new URLSearchParams();
    if (params.category) q.set('category', params.category);
    if (params.search) q.set('search', params.search);
    if (params.sort) q.set('sort', params.sort);
    if (params.inStock) q.set('inStock', 'true');
    if (params.page) q.set('page', params.page);
    if (params.limit) q.set('limit', params.limit || 12);
    return get(`/products?${q.toString()}`);
  },
  product: (slug) => get(`/products/${slug}`),
  createCart: (body = {}) => post('/carts', body),
  getCart: (token, editKey) => get(`/carts/${token}`, editKey ? { 'X-Cart-Key': editKey } : undefined),
  upsertItem: (token, editKey, body) => put(`/carts/${token}/items`, body, { 'X-Cart-Key': editKey }),
  removeItem: (token, editKey, itemId) => del(`/carts/${token}/items/${itemId}`, { 'X-Cart-Key': editKey }),
  whatsapp: (token) => get(`/carts/${token}/whatsapp`),
  track: (body) => post('/track', body)
};
