import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';
import { logger } from './middleware/error.js';

const app = createApp();

async function start() {
  try {
    await connectDB();
    const HOST = process.env.IP || process.env.HOST || '0.0.0.0';

    app.listen(env.port, HOST, () => {
      logger.info({ port: env.port, nodeEnv: env.nodeEnv }, 'server listening');
    });
  } catch (err) {
    logger.error({ err }, 'failed to start server');
    process.exit(1);
  }
}

start();
