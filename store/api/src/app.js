import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { env } from './config/env.js';
import { globalLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler, logger } from './middleware/error.js';
import publicRoutes from './routes/public.routes.js';
import cartRoutes from './routes/cart.routes.js';
import adminRoutes from './routes/admin.routes.js';
import miscRoutes from './routes/misc.routes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(cors({ origin: env.siteUrl, credentials: true }));
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));
  app.use(express.urlencoded({ extended: false }));
  app.use(cookieParser());
  app.use(pinoHttp({ logger }));

  const candidates = ['../../../docs/openapi.yaml', '../../docs/openapi.yaml', './docs/openapi.yaml'];
  const openapiPath = candidates.map((p) => path.resolve(__dirname, p)).find((p) => fs.existsSync(p)) ||
    path.resolve(__dirname, '../../../docs/openapi.yaml');
  let spec = { openapi: '3.0.0', info: { title: 'Happy Couples API', version: '1.0.0' }, paths: {} };
  try {
    if (fs.existsSync(openapiPath)) spec = YAML.parse(fs.readFileSync(openapiPath, 'utf8'));
  } catch (err) {
    logger.warn({ err: err.message }, 'failed to load openapi.yaml');
  }
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spec));

  app.use('/api', globalLimiter);
  app.use('/api', publicRoutes);
  app.use('/api', cartRoutes);
  app.use('/api/admin', adminRoutes);
  app.use(miscRoutes);

  app.get('/health', (_req, res) => res.status(200).json({ ok: true }));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
