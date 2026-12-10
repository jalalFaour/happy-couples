import { mongoose } from '../config/db.js';

const bannerSchema = new mongoose.Schema(
  {
    image: {
      publicId: { type: String, default: '' },
      url: { type: String, default: '' },
      width: { type: Number, default: 0 },
      height: { type: Number, default: 0 }
    },
    alt: { type: String, default: '' },
    linkPath: {
      type: String,
      required: true,
      validate: {
        validator: (v) => typeof v === 'string' && v.startsWith('/') && !/^(https?:|\/\/|javascript:)/i.test(v),
        message: 'linkPath must be an internal path starting with /'
      }
    },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    startsAt: { type: Date, default: null },
    endsAt: { type: Date, default: null }
  },
  { timestamps: true }
);

bannerSchema.index({ isActive: 1, sortOrder: 1 });

export const Banner = mongoose.model('Banner', bannerSchema);
