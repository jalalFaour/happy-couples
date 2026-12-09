import { mongoose } from '../config/db.js';

const sizePresetSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, unique: true, trim: true },
    sortOrder: { type: Number, default: 0 }
  },
  { timestamps: true }
);

export const SizePreset = mongoose.model('SizePreset', sizePresetSchema);
