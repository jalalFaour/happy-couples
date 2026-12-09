import { mongoose } from '../config/db.js';

const visitorDaySchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    visitorId: { type: String, required: true },
    expiresAt: { type: Date, default: () => new Date(Date.now() + 400 * 24 * 60 * 60 * 1000) }
  },
  { timestamps: false }
);

visitorDaySchema.index({ date: 1, visitorId: 1 }, { unique: true });
visitorDaySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const VisitorDay = mongoose.model('VisitorDay', visitorDaySchema);
