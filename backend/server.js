import path from 'path';
import net from 'net';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import userRoutes from './routes/userRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const unavailableProbeErrors = new Set([
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EADDRNOTAVAIL',
  'EAFNOSUPPORT',
]);

export async function isPortInUse(port) {
  for (const host of ['127.0.0.1', '::1']) {
    const isInUse = await new Promise((resolve, reject) => {
      const socket = net.createConnection({ host, port });
      socket.once('connect', () => {
        socket.destroy();
        resolve(true);
      });
      socket.once('error', (error) => {
        if (unavailableProbeErrors.has(error.code)) {
          resolve(false);
        } else {
          reject(error);
        }
      });
      socket.setTimeout(1000, () => {
        socket.destroy();
        reject(new Error(`Timed out checking ${host}:${port}.`));
      });
    });

    if (isInUse) {
      return true;
    }
  }

  return false;
}

export function createApp() {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests, please try again later.' },
  });
  app.use('/api', apiLimiter);

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Local uploads fallback directory
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

  app.get('/api/health', (req, res) => {
    const dbState = mongoose.connection.readyState;
    const dbStatus =
      dbState === 1 ? 'connected' : dbState === 2 ? 'connecting' : 'disconnected';
    res.json({
      success: true,
      service: 'unicart-backend',
      environment: env.nodeEnv,
      database: dbStatus,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/categories', categoryRoutes);
  app.use('/api/products', productRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/cart', cartRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/users', userRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

async function startServer() {
  let portInUse;
  try {
    portInUse = await isPortInUse(env.port);
  } catch (error) {
    console.error(`[Server] Failed to check port ${env.port}: ${error.message}`);
    process.exitCode = 1;
    return;
  }

  if (portInUse) {
    console.error(`[Server] Port ${env.port} is already in use. Set PORT to an available port.`);
    process.exitCode = 1;
    return;
  }

  try {
    await connectDB();
  } catch {
    console.warn('[Server] Starting without active MongoDB connection (check MONGO_URI).');
  }

  const app = createApp();
  const server = app.listen(env.port, () => {
    console.log(`[Server] UniCart API listening on http://localhost:${env.port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`[Server] Port ${env.port} is already in use. Set PORT to an available port.`);
    } else {
      console.error(`[Server] Failed to listen on port ${env.port}: ${error.message}`);
    }
    process.exitCode = 1;
    void mongoose.disconnect().catch((disconnectError) => {
      console.error(`[MongoDB] Failed to disconnect after startup error: ${disconnectError.message}`);
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  startServer();
}
