import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  { path: '/', name: 'home', component: () => import('@/views/store/HomeView.vue'), meta: { title: 'هابي كوبلز' } },
  { path: '/p/:slug', name: 'product', component: () => import('@/views/store/ProductView.vue') },
  { path: '/cart/:token?', name: 'cart', component: () => import('@/views/store/CartView.vue'), meta: { title: 'السلة' } },
  { path: '/admin/login', name: 'admin-login', component: () => import('@/views/admin/LoginView.vue'), meta: { title: 'دخول المشرف' } },
  {
    path: '/admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', name: 'admin-dashboard', component: () => import('@/views/admin/DashboardView.vue') },
      { path: 'products', name: 'admin-products', component: () => import('@/views/admin/ProductsView.vue') },
      { path: 'products/new', name: 'admin-product-new', component: () => import('@/views/admin/ProductEditView.vue') },
      { path: 'products/:id/edit', name: 'admin-product-edit', component: () => import('@/views/admin/ProductEditView.vue') },
      { path: 'categories', name: 'admin-categories', component: () => import('@/views/admin/CategoriesView.vue') },
      { path: 'presets', name: 'admin-presets', component: () => import('@/views/admin/PresetsView.vue') },
      { path: 'banners', name: 'admin-banners', component: () => import('@/views/admin/BannersView.vue') },
      { path: 'orders', name: 'admin-orders', component: () => import('@/views/admin/OrdersView.vue') },
      { path: 'orders/new', name: 'admin-order-new', component: () => import('@/views/admin/OrderNewView.vue') },
      { path: 'shipping', name: 'admin-shipping', component: () => import('@/views/admin/ShippingView.vue') },
      { path: 'settings', name: 'admin-settings', component: () => import('@/views/admin/SettingsView.vue') }
    ]
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/store/NotFoundView.vue'), meta: { title: 'الصفحة غير موجودة' } }
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior() {
    return { top: 0 };
  }
});

router.afterEach((to) => {
  const base = 'هابي كوبلز';
  document.title = to.meta.title ? `${to.meta.title} — ${base}` : base;
});

export default router;
