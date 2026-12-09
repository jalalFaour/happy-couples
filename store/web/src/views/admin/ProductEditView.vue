<script setup>
import { ref, reactive, computed, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ImageUploader from '@/components/admin/ImageUploader.vue';
import { adminApi } from '@/api/admin.js';
import { strings } from '@/strings.js';

const route = useRoute();
const router = useRouter();

const editingId = route.params.id || null;
const categories = ref([]);
const colorPresets = ref([]);
const sizePresets = ref([]);
const rate = ref(15000);
const loading = ref(editingId ? true : false);

const form = reactive({
  name: '',
  description: '',
  categoryId: '',
  priceUSD: 0,
  compareAtPriceUSD: null,
  images: [],
  hasVariants: false,
  stock: 0,
  variants: [],
  isActive: true,
  isPinnedBestSeller: false
});

const sypPreview = computed(() => {
  const syp = Math.round(((Number(form.priceUSD) || 0) * rate.value) / 500) * 500;
  return syp.toLocaleString('en-US') + ' ل.س';
});

const totalStock = computed(() => {
  if (!form.hasVariants) return Number(form.stock) || 0;
  return form.variants.reduce((sum, v) => sum + (v.sizes || []).reduce((s, sz) => s + (Number(sz.stock) || 0), 0), 0);
});

function addVariant() {
  form.variants.push({ colorName: '', colorHex: '#E58BA6', images: [], sizes: [] });
}
function removeVariant(i) {
  form.variants.splice(i, 1);
}
function addSize(v) {
  const label = sizePresets.value[0]?.label || 'Free Size';
  if (!v.sizes.some((s) => s.size === label)) v.sizes.push({ size: label, stock: 0 });
}
function removeSize(v, i) {
  v.sizes.splice(i, 1);
}
function pickColor(v) {
  const preset = colorPresets.value.find((c) => c.name === v.colorName);
  if (preset) v.colorHex = preset.hex;
}

async function save() {
  const body = {
    name: form.name,
    description: form.description,
    categoryId: form.categoryId,
    priceUSD: Number(form.priceUSD) || 0,
    compareAtPriceUSD: form.compareAtPriceUSD ? Number(form.compareAtPriceUSD) : null,
    images: form.images,
    hasVariants: form.hasVariants,
    stock: Number(form.stock) || 0,
    variants: form.variants.map((v) => ({
      colorName: v.colorName,
      colorHex: v.colorHex,
      images: v.images,
      sizes: v.sizes.map((s) => ({ size: s.size, stock: Number(s.stock) || 0 }))
    })),
    isActive: form.isActive,
    isPinnedBestSeller: form.isPinnedBestSeller
  };
  if (editingId) await adminApi.updateProduct(editingId, body);
  else await adminApi.createProduct(body);
  router.push('/admin/products');
}

async function init() {
  const [cats, colors, sizes, set] = await Promise.all([
    adminApi.categories(),
    adminApi.colors(),
    adminApi.sizes(),
    adminApi.settings()
  ]);
  categories.value = cats.items;
  colorPresets.value = colors.items;
  sizePresets.value = sizes.items;
  rate.value = set.settings.usdToSypRate;
}

async function loadProduct() {
  const res = await adminApi.product(editingId);
  const p = res.item;
  Object.assign(form, {
    name: p.name,
    description: p.description,
    categoryId: p.categoryId,
    priceUSD: p.priceUSD,
    compareAtPriceUSD: p.compareAtPriceUSD,
    images: p.images,
    hasVariants: p.hasVariants,
    stock: p.stock,
    variants: p.variants,
    isActive: p.isActive,
    isPinnedBestSeller: p.isPinnedBestSeller
  });
}

onMounted(async () => {
  await init();
  if (editingId) {
    await loadProduct();
    loading.value = false;
  }
  if (!categories.value.length) return;
  if (!form.categoryId) form.categoryId = categories.value[0]._id;
  if (form.hasVariants && !form.variants.length) addVariant();
});
</script>

<template>
  <div class="max-w-3xl">
    <h1 class="mb-4 text-xl font-bold text-text">{{ editingId ? strings.edit : strings.create }} — {{ strings.products }}</h1>
    <div v-if="loading" class="skeleton h-40 rounded-card" />
    <form v-else class="space-y-5" @submit.prevent="save">
      <div class="space-y-4 rounded-card border border-border bg-surface p-4 shadow-card">
        <div>
          <label class="text-sm text-muted">اسم المنتج</label>
          <input v-model="form.name" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" required />
        </div>
        <div>
          <label class="text-sm text-muted">الوصف</label>
          <textarea v-model="form.description" rows="3" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="text-sm text-muted">{{ strings.categories }}</label>
            <select v-model="form.categoryId" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text">
              <option v-for="c in categories" :key="c._id" :value="c._id">{{ c.name }}</option>
            </select>
          </div>
          <div>
            <label class="mb-2 block text-sm text-muted">{{ strings.active }}</label>
            <label class="flex items-center gap-2 text-sm text-muted">
              <input v-model="form.isActive" type="checkbox" class="h-4 w-4 accent-[var(--primary-strong)]" /> {{ strings.active }}
            </label>
          </div>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <label class="text-sm text-muted">{{ strings.priceUSD }}</label>
            <input v-model="form.priceUSD" type="number" step="0.01" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
            <p class="mt-1 text-[12px] text-muted">≈ {{ sypPreview }}</p>
          </div>
          <div>
            <label class="text-sm text-muted">{{ strings.compareAt }}</label>
            <input v-model="form.compareAtPriceUSD" type="number" step="0.01" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
          </div>
        </div>
        <div>
          <label class="mb-2 block text-sm text-muted">{{ strings.hasVariants }}</label>
          <button type="button" class="rounded-full border px-4 py-2 text-sm" :class="form.hasVariants ? 'border-primary bg-primary-soft text-primary-strong' : 'border-border bg-surface text-muted'" @click="form.hasVariants = !form.hasVariants">
            {{ form.hasVariants ? 'مفعّل' : 'معطّل' }}
          </button>
        </div>
        <div v-if="!form.hasVariants">
          <label class="text-sm text-muted">{{ strings.totalStock }}</label>
          <input v-model="form.stock" type="number" class="mt-1 w-full rounded-[12px] border border-border bg-bg px-3 py-2 text-text" />
        </div>
        <div v-else class="space-y-3">
          <div class="flex items-center justify-between">
            <h2 class="font-bold text-text">{{ strings.variants }}</h2>
            <p class="text-sm text-muted">{{ strings.totalStock }}: <span class="font-bold">{{ totalStock }}</span></p>
          </div>
          <div v-for="(v, vi) in form.variants" :key="vi" class="space-y-3 rounded-[12px] border border-border bg-surface-2 p-3">
            <div class="flex items-end gap-2">
              <div class="flex-1">
                <label class="text-sm text-muted">{{ strings.colorName }}</label>
                <input v-model="v.colorName" list="color-presets" class="mt-1 w-full rounded-[12px] border border-border bg-surface px-3 py-2 text-text" @change="pickColor(v)" />
                <datalist id="color-presets">
                  <option v-for="c in colorPresets" :key="c._id" :value="c.name" />
                </datalist>
              </div>
              <div>
                <label class="text-sm text-muted">{{ strings.colorHex }}</label>
                <input v-model="v.colorHex" type="color" class="mt-1 h-10 w-16 rounded-[12px] border border-border bg-surface" />
              </div>
              <button type="button" class="pb-1 text-danger" @click="removeVariant(vi)">✕</button>
            </div>
            <div>
              <label class="mb-1 block text-sm text-muted">{{ strings.upload }}</label>
              <ImageUploader v-model="v.images" :multiple="true" entity-type="product" />
            </div>
            <div>
              <label class="mb-1 block text-sm text-muted">{{ strings.stockPerSize }}</label>
              <div class="space-y-2">
                <div v-for="(s, si) in v.sizes" :key="si" class="flex items-center gap-2">
                  <input v-model="s.size" list="size-presets" class="w-32 rounded-[12px] border border-border bg-surface px-3 py-1.5 text-text" />
                  <datalist id="size-presets">
                    <option v-for="sz in sizePresets" :key="sz._id" :value="sz.label" />
                  </datalist>
                  <input v-model="s.stock" type="number" min="0" class="w-24 rounded-[12px] border border-border bg-surface px-3 py-1.5 text-text" />
                  <button type="button" class="text-danger" @click="removeSize(v, si)">✕</button>
                </div>
              </div>
              <button type="button" class="mt-2 text-sm text-primary-strong" @click="addSize(v)">{{ strings.addSize }}</button>
            </div>
          </div>
          <button type="button" class="rounded-full border border-primary px-5 py-2 text-sm text-primary-strong" @click="addVariant">{{ strings.addColor }}</button>
        </div>
        <div>
          <label class="mb-1 block text-sm text-muted">صور عامة</label>
          <ImageUploader v-model="form.images" :multiple="true" entity-type="product" />
        </div>
        <label class="flex items-center gap-2 text-sm text-muted">
          <input v-model="form.isPinnedBestSeller" type="checkbox" class="h-4 w-4 accent-[var(--primary-strong)]" /> {{ strings.pinBestSeller }}
        </label>
      </div>
      <button type="submit" class="rounded-full bg-primary-strong px-8 py-3 text-sm font-bold text-white press">{{ strings.save }}</button>
    </form>
  </div>
</template>
