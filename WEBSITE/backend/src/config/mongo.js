import mongoose from 'mongoose';

let connectionPromise = null;

export function isMongoEnabled() {
  return Boolean(process.env.MONGO_URI);
}

export async function connectMongo() {
  if (!isMongoEnabled()) {
    console.log('MongoDB disabled: MONGO_URI is not set. Using JSON file storage.');
    return null;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.MONGO_DB_NAME || undefined,
    });
  }

  await connectionPromise;
  console.log('MongoDB connected.');
  return mongoose.connection;
}
