import { get, post, put, patch, del } from './client.js';

export const adminApi = {
  login: (body) => post('/admin/auth/login', body),
  logout: () => post('/admin/auth/logout'),
  me: () => get('/admin/auth/me'),
  changePassword: (body) => post('/admin/auth/change-password', body),
  categories: () => get('/admin/categories'),
  createCategory: (body) => post('/admin/categories', body),
  updateCategory: (id, body) => put(`/admin/categories/${id}`, body),
  deleteCategory: (id) => del(`/admin/categories/${id}`),
  products: (params = {}) => {
    const q = new URLSearchParams();
    if (params.search) q.set('search', params.search);
    if (params.categoryId) q.set('categoryId', params.categoryId);
    if (params.page) q.set('page', params.page);
    if (params.limit) q.set('limit', params.limit || 20);
    return get(`/admin/products?${q.toString()}`);
  },
  product: (id) => get(`/admin/products/${id}`),
  createProduct: (body) => post('/admin/products', body),
  updateProduct: (id, body) => put(`/admin/products/${id}`, body),
  deleteProduct: (id) => del(`/admin/products/${id}`),
  patchStock: (id, stock) => patch(`/admin/products/${id}/stock`, { stock }),
  patchPin: (id, isPinnedBestSeller) => patch(`/admin/products/${id}/pin`, { isPinnedBestSeller }),
  patchActive: (id, isActive) => patch(`/admin/products/${id}/active`, { isActive }),
  colors: () => get('/admin/presets/colors'),
  createColor: (body) => post('/admin/presets/colors', body),
  updateColor: (id, body) => put(`/admin/presets/colors/${id}`, body),
  deleteColor: (id) => del(`/admin/presets/colors/${id}`),
  sizes: () => get('/admin/presets/sizes'),
  createSize: (body) => post('/admin/presets/sizes', body),
  updateSize: (id, body) => put(`/admin/presets/sizes/${id}`, body),
  deleteSize: (id) => del(`/admin/presets/sizes/${id}`),
  banners: () => get('/admin/banners'),
  createBanner: (body) => post('/admin/banners', body),
  updateBanner: (id, body) => put(`/admin/banners/${id}`, body),
  deleteBanner: (id) => del(`/admin/banners/${id}`),
  reorderBanners: (orderedIds) => patch('/admin/banners/reorder', { orderedIds }),
  shipping: () => get('/admin/shipping-companies'),
  createShipping: (body) => post('/admin/shipping-companies', body),
  updateShipping: (id, body) => put(`/admin/shipping-companies/${id}`, body),
  deleteShipping: (id) => del(`/admin/shipping-companies/${id}`),
  previewCart: (ref) => get(`/admin/carts/preview?ref=${encodeURIComponent(ref)}`),
  createOrder: (body) => post('/admin/orders', body),
  orders: (params = {}) => {
    const q = new URLSearchParams();
    if (params.status) q.set('status', params.status);
    if (params.search) q.set('search', params.search);
    if (params.from) q.set('from', params.from);
    if (params.to) q.set('to', params.to);
    if (params.page) q.set('page', params.page);
    return get(`/admin/orders?${q.toString()}`);
  },
  order: (id) => get(`/admin/orders/${id}`),
  updateOrderStatus: (id, status, note) => patch(`/admin/orders/${id}/status`, { status, note }),
  settings: () => get('/admin/settings'),
  updateSettings: (body) => put('/admin/settings', body),
  analytics: (range = '7d') => get(`/admin/analytics/overview?range=${range}`),
  uploadSignature: (entityType = 'product') => get(`/admin/uploads/signature?entityType=${entityType}`)
};
