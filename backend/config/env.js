import dotenv from 'dotenv';

dotenv.config();

const jwtSecret = process.env.JWT_SECRET?.trim();
if (!jwtSecret || jwtSecret.startsWith('replace_with_') || jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be set to a non-placeholder value of at least 32 characters.');
}
if (process.env.NODE_ENV === 'production' && !process.env.MONGO_URI?.trim()) {
  throw new Error('MONGO_URI must be configured in production.');
}

export const env = {
  port: Number(process.env.PORT) || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI?.trim() || 'mongodb://127.0.0.1:27017/unicart',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((url) => url.trim()),
  seedDataOnStart: process.env.SEED_DATABASE_ON_START === 'true',
  admin: {
    name: process.env.ADMIN_NAME?.trim() || '',
    usn: process.env.ADMIN_USN?.trim().toUpperCase() || '',
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || '',
    password: process.env.ADMIN_PASSWORD || '',
    phone: process.env.ADMIN_PHONE || '9999999999',
  },
  localDemoStudent: {
    name: process.env.LOCAL_DEMO_STUDENT_NAME?.trim() || '',
    usn: process.env.LOCAL_DEMO_STUDENT_USN?.trim().toUpperCase() || '',
    email: process.env.LOCAL_DEMO_STUDENT_EMAIL?.trim().toLowerCase() || '',
    password: process.env.LOCAL_DEMO_STUDENT_PASSWORD || '',
    phone: '',
    role: 'student',
  },
  lowStockThreshold: Number(process.env.LOW_STOCK_THRESHOLD) || 10,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};
