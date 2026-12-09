import { mongoose } from '../config/db.js';

const counterSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    seq: { type: Number, default: 0 }
  },
  { timestamps: false }
);

export const Counter = mongoose.model('Counter', counterSchema);

export async function nextSequence(key, session) {
  const opts = { new: true, upsert: true };
  if (session) opts.session = session;
  const doc = await Counter.findOneAndUpdate({ key }, { $inc: { seq: 1 } }, opts);
  return doc.seq;
}
