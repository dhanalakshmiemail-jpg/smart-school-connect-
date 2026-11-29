import mongoose from 'mongoose';
import { env } from './env';

interface Cache {
  conn?: typeof mongoose;
  promise?: Promise<typeof mongoose>;
}
const g = globalThis as unknown as { __sscMongoose?: Cache };
const cache: Cache = g.__sscMongoose ?? (g.__sscMongoose = {});

/** Reuses one connection across serverless invocations. */
export async function connectDb(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;
  if (!env.mongoUri) throw new Error('MONGODB_URI is not set.');
  mongoose.set('strictQuery', true);
  if (!cache.promise) {
    cache.promise = mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 8000, bufferCommands: false });
  }
  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = undefined;
    throw err;
  }
  return cache.conn;
}

export const dbState = () => ['disconnected', 'connected', 'connecting', 'disconnecting'][mongoose.connection.readyState] ?? 'unknown';
