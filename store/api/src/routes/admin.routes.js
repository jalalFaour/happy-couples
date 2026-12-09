import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { loginLimiter } from '../middleware/rateLimit.js';
import * as auth from '../controllers/auth.controller.js';
import * as category from '../controllers/admin.category.controller.js';
import * as product from '../controllers/admin.product.controller.js';
import * as presets from '../controllers/admin.presets.controller.js';
import * as banner from '../controllers/admin.banner.controller.js';
import * as shipping from '../controllers/admin.shipping.controller.js';
import * as order from '../controllers/admin.order.controller.js';
import * as settings from '../controllers/admin.settings.controller.js';
import * as analytics from '../controllers/admin.analytics.controller.js';
import * as upload from '../controllers/admin.upload.controller.js';
import { loginBody, changePasswordBody, categoryBody, colorPresetBody, sizePresetBody, bannerBody, shippingBody, orderCreateBody, orderStatusBody, settingsBody, productBody, productPatch, productPin, productStockBody, rangeQuery } from '../schemas.js';
import { z } from 'zod';

const router = Router();

router.post('/auth/login', loginLimiter, validate(loginBody), auth.login);
router.use(requireAuth);

router.post('/auth/logout', auth.logout);
router.get('/auth/me', auth.me);
router.post('/auth/change-password', validate(changePasswordBody), auth.changePassword);

router.get('/categories', category.list);
router.post('/categories', validate(categoryBody), category.create);
router.put('/categories/:id', validate(categoryBody), category.update);
router.delete('/categories/:id', category.remove);

router.get('/products', product.list);
router.get('/products/:id', product.get);
router.post('/products', validate(productBody), product.create);
router.put('/products/:id', validate(productBody), product.update);
router.patch('/products/:id/stock', validate(productStockBody), product.patchStock);
router.patch('/products/:id/pin', validate(productPin), product.patchPin);
router.patch('/products/:id/active', validate(productPatch), product.patchActive);
router.delete('/products/:id', product.remove);

router.get('/presets/colors', presets.listColors);
router.post('/presets/colors', validate(colorPresetBody), presets.createColor);
router.put('/presets/colors/:id', validate(colorPresetBody), presets.updateColor);
router.delete('/presets/colors/:id', presets.removeColor);
router.get('/presets/sizes', presets.listSizes);
router.post('/presets/sizes', validate(sizePresetBody), presets.createSize);
router.put('/presets/sizes/:id', validate(sizePresetBody), presets.updateSize);
router.delete('/presets/sizes/:id', presets.removeSize);

router.get('/banners', banner.list);
router.post('/banners', validate(bannerBody), banner.create);
router.put('/banners/:id', validate(bannerBody), banner.update);
router.patch('/banners/reorder', validate(z.object({ orderedIds: z.array(z.string()) })), banner.reorder);
router.delete('/banners/:id', banner.remove);

router.get('/shipping-companies', shipping.list);
router.post('/shipping-companies', validate(shippingBody), shipping.create);
router.put('/shipping-companies/:id', validate(shippingBody), shipping.update);
router.delete('/shipping-companies/:id', shipping.remove);

router.get('/carts/preview', order.preview);
router.post('/orders', validate(orderCreateBody), order.create);
router.get('/orders', order.list);
router.get('/orders/:id', order.get);
router.patch('/orders/:id/status', validate(orderStatusBody), order.updateStatus);

router.get('/settings', settings.get);
router.put('/settings', validate(settingsBody), settings.update);

router.get('/analytics/overview', validate(rangeQuery, 'query'), analytics.overview);

router.get('/uploads/signature', upload.signature);

export default router;
