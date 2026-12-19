import mongoose from 'mongoose';

const cached = globalThis.__campushireMongoose || {
  conn: null,
  promise: null,
};
globalThis.__campushireMongoose = cached;

const connectDB = async () => {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    console.warn('MONGO_URI is empty. Skipping MongoDB connection.');
    return null;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, {
        bufferCommands: false,
      })
      .then((mongooseInstance) => {
        console.log(`MongoDB connected: ${mongooseInstance.connection.host}`);
        return mongooseInstance;
      })
      .catch((error) => {
        cached.promise = null;
        console.error(`MongoDB connection failed: ${error.message}`);
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

export default connectDB;
