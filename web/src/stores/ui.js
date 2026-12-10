import { defineStore } from 'pinia';

const THEME_KEY = 'hc-theme';

export const useUiStore = defineStore('ui', {
  state: () => ({
    dark: document.documentElement.classList.contains('dark'),
    toasts: [],
    toastSeq: 0
  }),
  actions: {
    initTheme() {
      let t;
      try { t = localStorage.getItem(THEME_KEY); } catch { t = null; }
      const dark = t ? t === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      this.applyTheme(dark);
    },
    toggleTheme() {
      this.applyTheme(!this.dark);
    },
    applyTheme(dark) {
      this.dark = dark;
      document.documentElement.classList.toggle('dark', dark);
      try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch {}
    },
    toast(message, { action = null, duration = 3000 } = {}) {
      const id = ++this.toastSeq;
      this.toasts.push({ id, message, action });
      if (duration) setTimeout(() => this.removeToast(id), duration);
      return id;
    },
    removeToast(id) {
      this.toasts = this.toasts.filter((t) => t.id !== id);
    }
  }
});
