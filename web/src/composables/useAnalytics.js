import { storeApi } from '@/api/store.js';
import { API_BASE } from '@/api/client.js';

const VID_KEY = 'hc-visitor-id';
const VISIT_KEY = 'hc-session-visit';

let queue = [];
let flushTimer = null;

function visitorId() {
  let id = localStorage.getItem(VID_KEY);
  if (!id) {
    id = crypto.randomUUID?.() || `v-${Date.now()}-${Math.random().toString(16).slice(2)}`;
    localStorage.setItem(VID_KEY, id);
  }
  return id;
}

function flush() {
  if (!queue.length) return;
  const payload = { visitorId: visitorId(), events: queue.splice(0) };
  const body = JSON.stringify(payload);
  if (navigator.sendBeacon) {
    navigator.sendBeacon(`${API_BASE}/track`, new Blob([body], { type: 'application/json' }));
  } else {
    storeApi.track(payload).catch(() => {});
  }
}

function pushEvent(...events) {
  queue.push(...events);
  if (queue.length >= 10) { flush(); return; }
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 2500);
}

export function useAnalytics() {
  return {
    trackVisit() {
      if (sessionStorage.getItem(VISIT_KEY)) return;
      sessionStorage.setItem(VISIT_KEY, '1');
      pushEvent({ type: 'visit' });
    },
    trackProductView(productId) {
      pushEvent({ type: 'product_view', productId });
    },
    trackAddToCart(productId) {
      pushEvent({ type: 'add_to_cart', productId });
      flush();
    }
  };
}
