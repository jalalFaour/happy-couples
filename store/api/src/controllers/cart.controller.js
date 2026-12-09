import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { Errors } from '../utils/ApiError.js';
import { createCart, ensureCart, enrichCart, isEditable, upsertItem, removeItem, buildWhatsappMessage } from '../services/cart.service.js';
import { getSettings } from '../models/Settings.js';

export const create = asyncHandler(async (req, res) => {
  const result = await createCart(req.body);
  return send(res, result, 201);
});

export const get = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const settings = await getSettings();
  const cart = await ensureCart(token);
  const editKey = req.headers['x-cart-key'];
  const editable = editKey ? isEditable(cart, editKey) : false;
  const enriched = await enrichCart(cart, settings);
  enriched.editable = editable;
  return send(res, { cart: enriched });
});

export const upsert = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const editKey = req.headers['x-cart-key'];
  if (!editKey) throw Errors.FORBIDDEN('لا تملك صلاحية تعديل هذه السلة');
  const cart = await upsertItem(token, editKey, req.body);
  return send(res, { cart });
});

export const remove = asyncHandler(async (req, res) => {
  const { token, itemId } = req.params;
  const editKey = req.headers['x-cart-key'];
  if (!editKey) throw Errors.FORBIDDEN('لا تملك صلاحية تعديل هذه السلة');
  const cart = await removeItem(token, editKey, itemId);
  return send(res, { cart });
});

export const whatsapp = asyncHandler(async (req, res) => {
  const { token } = req.params;
  const { url, message, whatsappNumber } = await buildWhatsappMessage(token);
  return send(res, { url, message, whatsappNumber });
});
