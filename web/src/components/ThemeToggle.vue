<script setup>
import { useUiStore } from '@/stores/ui.js';
import { strings } from '@/strings.js';

const ui = useUiStore();
</script>

<template>
  <button class="grid h-11 w-11 place-items-center rounded-full border border-border bg-surface text-text transition hover:bg-surface-2" @click="ui.toggleTheme()">
    <svg v-if="!ui.dark" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
    <svg v-else width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  </button>
</template>
