import { z } from 'zod';

export const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, 'معرّف غير صالح');

export const pagination = {
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(48).optional().default(12)
};

export const productListQuery = z.object({
  category: z.string().optional(),
  search: z.string().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'bestselling']).optional().default('newest'),
  inStock: z.coerce.boolean().optional(),
  ...pagination
});

export const cartCreate = z.object({
  productId: objectId.optional(),
  variantId: objectId.optional().nullable(),
  size: z.string().optional().nullable(),
  qty: z.number().int().min(1).optional().default(1)
});

export const cartUpsert = z.object({
  productId: objectId,
  variantId: objectId.optional().nullable(),
  size: z.string().optional().nullable(),
  qty: z.number().int().min(0)
});

export const trackBody = z.object({
  visitorId: z.string().min(4).max(80),
  events: z.array(z.object({ type: z.enum(['visit', 'product_view', 'add_to_cart']), productId: objectId.optional() })).min(1).max(50)
});

export const loginBody = z.object({ email: z.string().email(), password: z.string().min(1) });
export const changePasswordBody = z.object({ currentPassword: z.string().min(1), newPassword: z.string().min(6) });

export const categoryBody = z.object({
  name: z.string().min(1),
  image: z.string().optional().default(''),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true)
});

export const colorPresetBody = z.object({ name: z.string().min(1), hex: z.string().regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/) });
export const sizePresetBody = z.object({ label: z.string().min(1), sortOrder: z.number().int().optional().default(0) });

export const bannerBody = z.object({
  image: z.object({ publicId: z.string().default(''), url: z.string().default(''), width: z.number().default(0), height: z.number().default(0) }),
  alt: z.string().default(''),
  linkPath: z.string().min(1).regex(/^\//).refine((v) => !/^(https?:|\/\/|javascript:)/i.test(v)),
  sortOrder: z.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
  startsAt: z.string().nullable().optional(),
  endsAt: z.string().nullable().optional()
});

export const shippingBody = z.object({ name: z.string().min(1), phone: z.string().optional().default(''), notes: z.string().optional().default(''), isActive: z.boolean().optional().default(true) });

export const orderCreateBody = z.object({
  ref: z.string().min(5),
  customerName: z.string().min(1),
  customerPhone: z.string().min(5),
  shippingCompanyId: objectId.optional().nullable(),
  notes: z.string().optional().default(''),
  adjustments: z.array(z.object({ itemId: objectId, qty: z.number().int().min(0) })).optional().default([])
});

export const orderStatusBody = z.object({ status: z.enum(['placed', 'shipped', 'delivered_paid', 'returned']), note: z.string().optional().default('') });

export const settingsBody = z.object({
  usdToSypRate: z.number().min(1).optional(),
  displayCurrency: z.enum(['SYP', 'USD']).optional(),
  whatsappNumber: z.string().regex(/^[0-9]{8,15}$/).optional(),
  storeName: z.string().min(1).optional(),
  bestSellerMode: z.enum(['auto', 'manual']).optional(),
  bestSellerLimit: z.number().int().min(1).max(50).optional(),
  cartExpiryDays: z.number().int().min(1).max(90).optional()
});

export const productBody = z.object({
  name: z.string().min(1),
  description: z.string().optional().default(''),
  categoryId: objectId,
  priceUSD: z.number().min(0),
  compareAtPriceUSD: z.number().nullable().optional(),
  images: z.array(z.any()).optional().default([]),
  hasVariants: z.boolean().optional().default(false),
  stock: z.number().int().min(0).optional().default(0),
  variants: z.array(z.any()).optional().default([]),
  isActive: z.boolean().optional().default(true),
  isPinnedBestSeller: z.boolean().optional().default(false)
});

export const productPatch = z.object({ isActive: z.boolean() });
export const productPin = z.object({ isPinnedBestSeller: z.boolean() });
export const productStockBody = z.object({ stock: z.number().int().min(0) });
export const rangeQuery = z.object({ range: z.enum(['7d', '30d', '90d']).optional().default('7d') });
