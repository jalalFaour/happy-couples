import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load the repo-root .env regardless of the process CWD (npm workspaces and Docker
// set the CWD to a subfolder). A local CWD .env still overrides when present.
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });
dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 4000),
  siteUrl: process.env.SITE_URL || 'http://localhost:5173',
  mongoUri:
    process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/happy_couples?replicaSet=rs0',
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@happycouples.com',
  adminPassword: process.env.ADMIN_PASSWORD || 'admin12345',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || ''
  }
};

export const isProd = env.nodeEnv === 'production';
