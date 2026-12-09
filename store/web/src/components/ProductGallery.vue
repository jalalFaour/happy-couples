<script setup>
import { ref, computed } from 'vue';
import { srcset } from '@/utils/image.js';

const props = defineProps({
  images: { type: Array, default: () => [] },
  alt: { type: String, default: '' }
});

const index = ref(0);
const zoom = ref(false);
const urls = computed(() => props.images.map((i) => i.url).filter(Boolean));
const active = computed(() => urls.value[index.value] || '');
const touchStartX = ref(0);

function go(i) {
  const n = urls.value.length;
  if (!n) return;
  index.value = (i + n) % n;
}
function onTouchStart(e) { touchStartX.value = e.changedTouches[0].clientX; }
function onTouchEnd(e) {
  const dx = e.changedTouches[0].clientX - touchStartX.value;
  if (dx < -40) go(index.value + 1);
  else if (dx > 40) go(index.value - 1);
}
</script>

<template>
  <div>
    <div class="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-surface-2" @touchstart.passive="onTouchStart" @touchend.passive="onTouchEnd">
      <img v-if="active" :src="active" :srcset="srcset(active, [480, 640, 960])" sizes="(max-width: 768px) 100vw, 50vw" :alt="alt" class="h-full w-full cursor-zoom-in object-cover" @click="zoom = true" decoding="async" />
      <div v-else class="skeleton h-full w-full" />
    </div>
    <div v-if="urls.length > 1" class="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
      <button v-for="(u, i) in urls" :key="i" class="h-16 w-14 shrink-0 overflow-hidden rounded-img border-2" :class="i === index ? 'border-primary-strong' : 'border-transparent'" @click="go(i)">
        <img :src="u" class="h-full w-full object-cover" :alt="`${alt} ${i + 1}`" loading="lazy" />
      </button>
    </div>
    <Teleport to="body">
      <div v-if="zoom" class="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4" @click="zoom = false">
        <img :src="active" class="max-h-full max-w-full object-contain" :alt="alt" />
        <button class="absolute end-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white" @click="zoom = false">✕</button>
      </div>
    </Teleport>
  </div>
</template>
