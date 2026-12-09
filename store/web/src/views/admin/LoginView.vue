<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAdminStore } from '@/stores/admin.js';
import { strings } from '@/strings.js';

const router = useRouter();
const admin = useAdminStore();

const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

async function submit() {
  if (!email.value || !password.value) return;
  loading.value = true;
  error.value = '';
  try {
    await admin.login(email.value, password.value);
    router.replace('/admin');
  } catch (err) {
    error.value = err.message || strings.errorGeneric;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-bg px-4">
    <form class="w-full max-w-sm rounded-[16px] border border-border bg-surface p-6 shadow-hover" @submit.prevent="submit">
      <h1 class="text-center text-xl font-bold text-text">{{ strings.adminLogin }}</h1>
      <label class="mt-5 block text-sm text-muted">{{ strings.email }}</label>
      <input v-model="email" type="email" dir="ltr" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2.5 text-text" required />
      <label class="mt-4 block text-sm text-muted">{{ strings.password }}</label>
      <input v-model="password" type="password" dir="ltr" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2.5 text-text" required />
      <p v-if="error" class="mt-3 text-sm text-danger">{{ error }}</p>
      <button class="mt-5 w-full rounded-full bg-primary-strong py-3 text-sm font-bold text-white press disabled:opacity-50" :disabled="loading">{{ loading ? strings.loading : strings.login }}</button>
    </form>
  </div>
</template>
