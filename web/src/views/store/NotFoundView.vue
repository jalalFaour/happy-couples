<script setup>
import { RouterLink } from 'vue-router';
import EmptyState from '@/components/EmptyState.vue';
import { strings } from '@/strings.js';
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center px-4">
    <EmptyState title="404" :description="strings.noProductsHome" />
    <RouterLink to="/" class="mt-4 rounded-full bg-primary-strong px-6 py-3 text-sm font-bold text-white press">{{ strings.home }}</RouterLink>
  </div>
</template>
