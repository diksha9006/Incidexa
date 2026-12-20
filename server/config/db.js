const mongoose = require('mongoose');

// Connects to MongoDB using the connection string from the environment.
// The connection string is read from server/.env (MONGO_URI) and is never printed.
const connectDB = async (uri) => {
  if (!uri) {
    throw new Error(
      'MONGO_URI is not set. Copy server/.env.example to server/.env and add your own MongoDB connection string.'
    );
  }

  // Log what happens to the connection after the first successful connect.
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected'));
  mongoose.connection.on('reconnected', () => console.log('MongoDB reconnected'));
  mongoose.connection.on('error', (err) => console.error('MongoDB connection error:', err.message));

  try {
    // Fail after 10 seconds (instead of 30) if the database cannot be reached.
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  } catch (err) {
    throw new Error(
      `Could not connect to MongoDB: ${err.message}\n` +
        'Check your MONGO_URI, your username/password, and that your IP address is allowed in MongoDB Atlas > Network Access.'
    );
  }
  console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
};

module.exports = connectDB;
