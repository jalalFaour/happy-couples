<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { srcset } from '@/utils/image.js';

const props = defineProps({
  items: { type: Array, default: () => [] }
});

const index = ref(0);
let timer = null;
let touchStartX = 0;

const active = computed(() => props.items[index.value] || null);

function go(i) {
  const n = props.items.length;
  if (!n) return;
  index.value = (i + n) % n;
}
const next = () => go(index.value + 1);
const prev = () => go(index.value - 1);

function start() { stop(); timer = setInterval(next, 5000); }
function stop() { if (timer) clearInterval(timer); }

function onTouchStart(e) { touchStartX = e.changedTouches[0].clientX; stop(); }
function onTouchEnd(e) {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (dx < -40) next();
  else if (dx > 40) prev();
  start();
}

onMounted(start);
onUnmounted(stop);
watch(() => props.items.length, start);
</script>

<template>
  <div v-if="items.length" class="relative overflow-hidden rounded-[16px] shadow-card" @mouseenter="stop" @mouseleave="start" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
    <div class="relative aspect-[16/9] md:aspect-[21/9]">
      <Transition name="fade" mode="out-in">
        <RouterLink :key="active?._id" :to="active?.linkPath || '/'" class="block h-full w-full">
          <img :src="active?.image?.url || ''" :srcset="srcset(active?.image?.url, [640, 960, 1280, 1600])" sizes="100vw" :alt="active?.alt || ''" :width="active?.image?.width || 1200" :height="active?.image?.height || 400" class="h-full w-full object-cover" fetchpriority="high" decoding="async" />
        </RouterLink>
      </Transition>
    </div>
    <div class="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
      <button v-for="(b, i) in items" :key="i" class="h-2 rounded-full transition-all" :class="i === index ? 'w-5 bg-white' : 'w-2 bg-white/60'" @click="go(i)" />
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active { transition: opacity 0.4s ease; }
.fade-enter-from,
.fade-leave-to { opacity: 0; }
</style>
