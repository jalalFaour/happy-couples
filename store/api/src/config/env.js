import dotenv from 'dotenv';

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
