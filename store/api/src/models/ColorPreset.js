import { mongoose } from '../config/db.js';

const colorPresetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    hex: { type: String, required: true, trim: true, match: /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/ }
  },
  { timestamps: true }
);

export const ColorPreset = mongoose.model('ColorPreset', colorPresetSchema);
