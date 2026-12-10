import { mongoose } from '../config/db.js';
import { nanoid } from 'nanoid';

const cartItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    variantId: { type: mongoose.Schema.Types.ObjectId, default: null },
    size: { type: String, default: null },
    qty: { type: Number, required: true, min: 1 }
  },
  { _id: true }
);

const cartSchema = new mongoose.Schema(
  {
    token: { type: String, required: true, unique: true },
    editKey: { type: String, required: true },
    items: { type: [cartItemSchema], default: [] },
    status: { type: String, enum: ['active', 'ordered'], default: 'active' },
    orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null },
    expiresAt: { type: Date, required: true },
    lastActivityAt: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

cartSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0, partialFilterExpression: { status: 'active' } }
);
cartSchema.index({ status: 1, lastActivityAt: -1 });

export const Cart = mongoose.model('Cart', cartSchema);

export function newCartTokens() {
  return { token: nanoid(21), editKey: nanoid(33) };
}
