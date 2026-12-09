<script setup>
import { ref } from 'vue';
import imageCompression from 'browser-image-compression';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  entityType: { type: String, default: 'product' },
  multiple: { type: Boolean, default: true }
});
const emit = defineEmits(['update:modelValue']);

const fileInput = ref(null);
const uploading = ref(false);
const progress = ref(0);

async function makeBlur(file) {
  try {
    const compressed = await imageCompression(file, { maxSizeMB: 0.01, maxWidthOrHeight: 20, useWebWorker: true });
    const buf = await compressed.arrayBuffer();
    const b64 = arrayBufferToBase64(buf);
    return `data:${compressed.type};base64,${b64}`;
  } catch {
    return '';
  }
}

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function onFiles(e) {
  const files = Array.from(e.target.files || []);
  if (!files.length) return;
  uploading.value = true;
  progress.value = 0;

  try {
    const signature = await adminApi.uploadSignature(props.entityType);
    if (!signature.configured) {
      const urls = await Promise.all(files.map(async (f) => ({ publicId: '', url: URL.createObjectURL(f), width: 0, height: 0, blurDataUrl: '' })));
      emit('update:modelValue', [...props.modelValue, ...urls]);
      uploading.value = false;
      return;
    }

    let results = [...props.modelValue];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const compressed = await imageCompression(file, { maxSizeMB: 0.4, maxWidthOrHeight: 1600, useWebWorker: true });
      const fd = new FormData();
      fd.append('file', compressed);
      fd.append('api_key', signature.apiKey);
      fd.append('timestamp', String(signature.timestamp));
      fd.append('signature', signature.signature);
      fd.append('folder', signature.folder);

      const res = await fetch(`https://api.cloudinary.com/v1_1/${signature.cloudName}/image/upload`, { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || 'فشل الرفع');
      results.push({ publicId: data.public_id, url: data.secure_url, width: data.width, height: data.height, blurDataUrl: await makeBlur(compressed) });
      progress.value = Math.round(((i + 1) / files.length) * 100);
    }
    emit('update:modelValue', results);
  } catch (err) {
    window.alert(err.message || strings.errorGeneric);
  } finally {
    uploading.value = false;
    if (fileInput.value) fileInput.value.value = '';
  }
}

function removeAt(idx) {
  const next = [...props.modelValue];
  next.splice(idx, 1);
  emit('update:modelValue', next);
}

function move(idx, dir) {
  const next = [...props.modelValue];
  const target = idx + dir;
  if (target < 0 || target >= next.length) return;
  [next[idx], next[target]] = [next[target], next[idx]];
  emit('update:modelValue', next);
}
</script>

<template>
  <div>
    <div class="flex flex-wrap gap-3">
      <div v-for="(img, i) in modelValue" :key="i" class="relative h-24 w-24 overflow-hidden rounded-img border border-border">
        <img :src="img.url" class="h-full w-full object-cover" :alt="`صورة ${i + 1}`" />
        <button class="absolute left-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" @click="removeAt(i)">✕</button>
        <div class="absolute bottom-1 left-1 flex gap-1">
          <button class="grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" @click="move(i, -1)">‹</button>
          <button class="grid h-6 w-6 place-items-center rounded-full bg-black/60 text-white" @click="move(i, 1)">›</button>
        </div>
      </div>
      <button type="button" class="grid h-24 w-24 place-items-center rounded-img border-2 border-dashed border-border text-2xl text-muted hover:border-primary" :disabled="uploading" @click="fileInput.click()">
        {{ uploading ? `${progress}%` : '+' }}
      </button>
    </div>
    <input ref="fileInput" type="file" accept="image/*" class="hidden" :multiple="multiple" @change="onFiles" />
    <p class="mt-1 text-[12px] text-muted">تُضغط الصور تلقائياً قبل الرفع.</p>
  </div>
</template>
