<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import ProductCard from './ProductCard.vue';
import SkeletonCard from './SkeletonCard.vue';
import EmptyState from './EmptyState.vue';
import { strings } from '@/strings.js';

const props = defineProps({
  items: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  hasMore: { type: Boolean, default: false },
  loadingMore: { type: Boolean, default: false }
});
const emit = defineEmits(['load-more']);

const sentinel = ref(null);
let observer = null;

onMounted(() => {
  observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && props.hasMore && !props.loadingMore) emit('load-more');
  }, { rootMargin: '200px' });
  if (sentinel.value) observer.observe(sentinel.value);
});
onUnmounted(() => observer?.disconnect());
</script>

<template>
  <div>
    <div v-if="loading" class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
      <SkeletonCard v-for="n in 8" :key="n" />
    </div>
    <div v-else-if="items.length === 0">
      <EmptyState :title="strings.noProducts" />
    </div>
    <template v-else>
      <div class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        <ProductCard v-for="p in items" :key="p.id" :product="p" />
      </div>
      <div v-if="loadingMore" class="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <SkeletonCard v-for="n in 4" :key="n" />
      </div>
      <button v-else-if="hasMore" class="mx-auto mt-6 block rounded-full border border-border bg-surface px-6 py-2.5 text-sm font-medium text-primary-strong transition hover:bg-surface-2 press" @click="emit('load-more')">{{ strings.loadMore }}</button>
      <div ref="sentinel" class="h-4" />
    </template>
  </div>
</template>
