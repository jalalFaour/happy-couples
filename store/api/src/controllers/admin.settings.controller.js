import { Settings, getSettings } from '../models/Settings.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { send } from '../utils/send.js';
import { invalidateHome } from '../services/home.service.js';

export const get = asyncHandler(async (_req, res) => {
  const settings = await getSettings();
  return send(res, { settings });
});

export const update = asyncHandler(async (req, res) => {
  const settings = await getSettings();
  Object.assign(settings, req.body);
  await settings.save();
  invalidateHome();
  return send(res, { settings });
});
