import { defineStore } from 'pinia';
import { storeApi } from '@/api/store.js';

const TOKEN_KEY = 'hc-cart-token';
const KEY_KEY = 'hc-cart-key';
const DATA_KEY = 'hc-cart-data';

export const useCartStore = defineStore('cart', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || null,
    editKey: localStorage.getItem(KEY_KEY) || null,
    cart: readCache(),
    loading: false,
    bump: false
  }),
  getters: {
    count: (s) => s.cart?.itemCount || 0,
    isEditable: (s) => Boolean(s.cart?.editable),
    items: (s) => s.cart?.items || []
  },
  actions: {
    persist() {
      if (this.token) localStorage.setItem(TOKEN_KEY, this.token); else localStorage.removeItem(TOKEN_KEY);
      if (this.editKey) localStorage.setItem(KEY_KEY, this.editKey); else localStorage.removeItem(KEY_KEY);
      if (this.cart) localStorage.setItem(DATA_KEY, JSON.stringify(this.cart)); else localStorage.removeItem(DATA_KEY);
    },
    clear() {
      this.token = null;
      this.editKey = null;
      this.cart = null;
      this.persist();
    },
    setCart(cart, { editable = false } = {}) {
      if (!cart) return;
      this.cart = cart;
      this.cart.editable = Boolean(editable);
      this.persist();
    },
    async addToCart({ productId, variantId, size, qty = 1 }) {
      this.loading = true;
      try {
        if (!this.token) {
          const res = await storeApi.createCart({ productId, variantId, size, qty });
          this.token = res.token;
          this.editKey = res.editKey;
          this.setCart(res.cart, { editable: true });
        } else {
          const res = await storeApi.upsertItem(this.token, this.editKey, { productId, variantId, size, qty });
          this.setCart(res.cart, { editable: true });
        }
        this.bump = true;
        setTimeout(() => (this.bump = false), 350);
        return true;
      } catch (err) {
        if (err.status === 404 || err.status === 410) {
          this.clear();
          return this.addToCart({ productId, variantId, size, qty });
        }
        throw err;
      } finally {
        this.loading = false;
      }
    },
    async updateQty(item, qty) {
      const res = await this._mutate(() =>
        storeApi.upsertItem(this.token, this.editKey, { productId: item.productId, variantId: item.variantId, size: item.size, qty })
      );
      this.setCart(res.cart, { editable: true });
      return res.cart;
    },
    async removeItem(itemId) {
      const res = await this._mutate(() => storeApi.removeItem(this.token, this.editKey, itemId));
      this.setCart(res.cart, { editable: true });
      return res.cart;
    },
    async _mutate(fn) {
      try {
        return await fn();
      } catch (err) {
        if (err.status === 404 || err.status === 410) this.clear();
        throw err;
      }
    },
    async refresh(tokenOverride) {
      const token = tokenOverride || this.token;
      if (!token) return;
      try {
        const res = await storeApi.getCart(token, this.editKey || undefined);
        const editable = Boolean(res.cart.editable);
        if (tokenOverride && res.cart.token) this.token = res.cart.token;
        this.setCart(res.cart, { editable });
      } catch (err) {
        if (err.status === 404 || err.status === 410) {
          if (!tokenOverride) this.clear();
        }
        throw err;
      }
    }
  }
});

function readCache() {
  try {
    const raw = localStorage.getItem(DATA_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
