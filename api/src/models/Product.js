import { mongoose } from '../config/db.js';

const imageSchema = new mongoose.Schema(
  {
    publicId: { type: String, default: '' },
    url: { type: String, default: '' },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    blurDataUrl: { type: String, default: '' }
  },
  { _id: false }
);

const sizeSchema = new mongoose.Schema(
  { size: { type: String, required: true, trim: true }, stock: { type: Number, required: true, min: 0, default: 0 } },
  { _id: false }
);

const variantSchema = new mongoose.Schema(
  {
    colorName: { type: String, required: true, trim: true },
    colorHex: { type: String, required: true, trim: true },
    images: { type: [imageSchema], default: [] },
    sizes: { type: [sizeSchema], default: [] }
  },
  { timestamps: false }
);

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    description: { type: String, default: '' },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    priceUSD: { type: Number, required: true, min: 0 },
    compareAtPriceUSD: { type: Number, default: null, min: 0 },
    images: { type: [imageSchema], default: [] },
    hasVariants: { type: Boolean, default: false },
    stock: { type: Number, default: 0, min: 0 },
    variants: { type: [variantSchema], default: [] },
    totalStock: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    isPinnedBestSeller: { type: Boolean, default: false },
    stats: { views: { type: Number, default: 0 }, addToCart: { type: Number, default: 0 }, sold: { type: Number, default: 0 } }
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', description: 'text' });
productSchema.index({ categoryId: 1, isActive: 1 });
productSchema.index({ isPinnedBestSeller: 1 });
productSchema.index({ totalStock: 1 });

productSchema.methods.computeTotalStock = function computeTotalStock() {
  const total = this.hasVariants
    ? this.variants.reduce((sum, v) => sum + v.sizes.reduce((s, sz) => s + (Number(sz.stock) || 0), 0), 0)
    : Number(this.stock) || 0;
  this.totalStock = total;
  return total;
};

productSchema.methods.hasValidVariants = function hasValidVariants() {
  if (!this.hasVariants) return !this.variants.length;
  return this.variants.length > 0 && this.variants.every((v) => v.colorName && (v.sizes || []).length > 0);
};

productSchema.pre('validate', function (next) {
  if (this.compareAtPriceUSD != null && this.priceUSD != null && this.compareAtPriceUSD <= this.priceUSD) {
    this.compareAtPriceUSD = null;
  }
  next();
});

export const Product = mongoose.model('Product', productSchema);
