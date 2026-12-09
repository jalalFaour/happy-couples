import { mongoose } from '../config/db.js';

const dailyStatSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, unique: true },
    visits: { type: Number, default: 0 },
    uniqueVisitors: { type: Number, default: 0 },
    productViews: { type: Number, default: 0 },
    addToCart: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const DailyStat = mongoose.model('DailyStat', dailyStatSchema);
