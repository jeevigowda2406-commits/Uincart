import mongoose from 'mongoose';
import { env } from './env.js';

function safeErrorMessage(error) {
  return String(error.message).replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, '$1[redacted]@');
}

export async function connectDB() {
  try {
    const conn = await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (error) {
    console.error(`[MongoDB] Connection error: ${safeErrorMessage(error)}`);
    throw error;
  }
}
