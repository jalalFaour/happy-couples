import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import { trackLimiter } from '../middleware/rateLimit.js';
import { optionalAuth } from '../middleware/auth.js';
import * as store from '../controllers/store.controller.js';
import * as product from '../controllers/product.controller.js';
import * as track from '../controllers/track.controller.js';
import { productListQuery, trackBody } from '../schemas.js';

const router = Router();

router.get('/store/home', store.home);
router.get('/settings/public', store.publicSettingsHandler);
router.get('/categories', store.categories);

router.get('/products', validate(productListQuery, 'query'), product.list);
router.get('/products/:slug', product.getBySlug);

router.post('/track', trackLimiter, optionalAuth, validate(trackBody), track.track);

export default router;
