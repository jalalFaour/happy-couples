import { mongoose } from '../config/db.js';

const shippingCompanySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export const ShippingCompany = mongoose.model('ShippingCompany', shippingCompanySchema);
