import { Router } from 'express';
import { validate } from '../middleware/validate.js';
import * as cart from '../controllers/cart.controller.js';
import { cartCreate, cartUpsert } from '../schemas.js';

const router = Router();

router.post('/carts', validate(cartCreate), cart.create);
router.get('/carts/:token', cart.get);
router.put('/carts/:token/items', validate(cartUpsert), cart.upsert);
router.delete('/carts/:token/items/:itemId', cart.remove);
router.get('/carts/:token/whatsapp', cart.whatsapp);

export default router;
