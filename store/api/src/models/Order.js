import { mongoose } from '../config/db.js';

const orderItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    productName: { type: String, required: true },
    colorName: { type: String, default: null },
    colorHex: { type: String, default: null },
    size: { type: String, default: null },
    qty: { type: Number, required: true, min: 1 },
    unitPriceUSD: { type: Number, required: true },
    imageUrl: { type: String, default: '' }
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    at: { type: Date, default: Date.now },
    note: { type: String, default: '' }
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: Number, required: true, unique: true },
    cartId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cart', required: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    shippingCompanyId: { type: mongoose.Schema.Types.ObjectId, ref: 'ShippingCompany', default: null },
    shippingCompanySnapshot: { name: { type: String, default: '' }, phone: { type: String, default: '' } },
    notes: { type: String, default: '' },
    items: { type: [orderItemSchema], default: [] },
    totalUSD: { type: Number, required: true, default: 0 },
    usdToSypRateAtOrder: { type: Number, default: 0 },
    totalSYP: { type: Number, default: 0 },
    status: { type: String, enum: ['placed', 'shipped', 'delivered_paid', 'returned'], default: 'placed' },
    stockDeducted: { type: Boolean, default: false },
    stockReverted: { type: Boolean, default: false },
    statusHistory: { type: [statusHistorySchema], default: [] }
  },
  { timestamps: true }
);

orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ customerName: 1 });
orderSchema.index({ customerPhone: 1 });

export const Order = mongoose.model('Order', orderSchema);
