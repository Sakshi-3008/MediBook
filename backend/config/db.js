import mongoose from 'mongoose';

export default async function connectDB() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  const options = process.env.MONGO_DB_NAME ? { dbName: process.env.MONGO_DB_NAME } : undefined;
  await mongoose.connect(process.env.MONGO_URI, options);
  console.log(`MongoDB connected: ${mongoose.connection.host}`);
}
