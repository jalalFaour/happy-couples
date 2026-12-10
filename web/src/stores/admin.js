import { defineStore } from 'pinia';
import { adminApi } from '@/api/admin.js';

export const useAdminStore = defineStore('admin', {
  state: () => ({ admin: null, ready: false }),
  getters: {
    isLoggedIn: (s) => Boolean(s.admin)
  },
  actions: {
    async checkAuth() {
      try {
        const res = await adminApi.me();
        this.admin = res.admin;
      } catch {
        this.admin = null;
      } finally {
        this.ready = true;
      }
      return this.admin;
    },
    async login(email, password) {
      const res = await adminApi.login({ email, password });
      this.admin = res.admin;
      return res.admin;
    },
    async logout() {
      try { await adminApi.logout(); } catch {}
      this.admin = null;
    },
    async changePassword(payload) {
      await adminApi.changePassword(payload);
    }
  }
});
