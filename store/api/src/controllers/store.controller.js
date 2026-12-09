import { asyncHandler } from '../utils/asyncHandler.js';
import { getHomePayload, getPublicCategories, publicSettings } from '../services/home.service.js';
import { getSettings } from '../models/Settings.js';
import { send } from '../utils/send.js';

export const home = asyncHandler(async (_req, res) => {
  const payload = await getHomePayload();
  return send(res, payload);
});

export const categories = asyncHandler(async (_req, res) => {
  const categories = await getPublicCategories();
  return send(res, { items: categories, total: categories.length });
});

export const publicSettingsHandler = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  return send(res, publicSettings(settings));
});
