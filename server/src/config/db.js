import mongoose from 'mongoose';
import { env } from './env.js';

let isConnected = false;

export function isDatabaseReady() {
  return isConnected && mongoose.connection.readyState === 1;
}

export async function connectDatabase() {
  if (isDatabaseReady()) {
    return mongoose.connection;
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    isConnected = true;
    console.log(`[MongoDB] Connected to database "${env.mongoDbName}"`);
  });

  mongoose.connection.on('error', (err) => {
    isConnected = false;
    console.error('[MongoDB] Connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
    console.warn('[MongoDB] Disconnected from Atlas');
  });

  await mongoose.connect(env.mongoUri, {
    dbName: env.mongoDbName,
    serverSelectionTimeoutMS: 10000,
  });

  isConnected = true;
  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    isConnected = false;
    console.log('[MongoDB] Connection closed cleanly');
  }
}
