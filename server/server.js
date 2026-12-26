const path = require('path');

// Load server/.env regardless of the terminal directory.
require('dotenv').config({
  path: path.join(__dirname, '.env'),
});

const mongoose = require('mongoose');
const app = require('./app');
const connectDB = require('./config/db');

const {
  validateAuthConfig,
} = require('./config/auth');

const User = require('./models/User');
const Session = require('./models/Session');
const LoginAttempt = require('./models/LoginAttempt');

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    // Validate JWT configuration before starting the server.
    validateAuthConfig();

    // Connect to MongoDB.
    await connectDB(process.env.MONGO_URI);

    // Ensure authentication indexes exist before
    // accepting incoming API requests.
    await Promise.all([
      User.createIndexes(),
      Session.createIndexes(),
      LoginAttempt.createIndexes(),
    ]);

    const server = app.listen(PORT, () =>
      console.log(
        `Incidexa API running on http://localhost:${PORT}`
      )
    );

    // Close the HTTP server and database connection cleanly
    // when Ctrl+C is pressed or a deployment restarts.
    const shutdown = (signal) => {
      console.log(
        `${signal} received, shutting down...`
      );

      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error(
      'Failed to start server:',
      err.message
    );

    process.exit(1);
  }
};

process.on('unhandledRejection', (reason) => {
  console.error(
    'Unhandled promise rejection:',
    reason
  );
});

start();
