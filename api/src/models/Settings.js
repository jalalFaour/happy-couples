import { mongoose } from '../config/db.js';

const settingsSchema = new mongoose.Schema(
  {
    usdToSypRate: { type: Number, default: 15000, min: 1 },
    displayCurrency: { type: String, enum: ['SYP', 'USD'], default: 'SYP' },
    whatsappNumber: { type: String, default: '963900000000', trim: true },
    storeName: { type: String, default: 'هابي كوبلز', trim: true },
    bestSellerMode: { type: String, enum: ['auto', 'manual'], default: 'auto' },
    bestSellerLimit: { type: Number, default: 8, min: 1 },
    cartExpiryDays: { type: Number, default: 5, min: 1 }
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);

export async function getSettings() {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  return settings;
}
