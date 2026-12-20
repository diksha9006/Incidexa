
const mongoose = require('mongoose');

// Use "describeDb" instead of "describe" for tests that need a database.
// They are skipped automatically when no test database is available.
const dbAvailable = Boolean(process.env.TEST_MONGO_URI);
const describeDb = dbAvailable ? describe : describe.skip;

const connect = async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI, {
    runtimeAdapters: {
      os: require('os')
    }
  });

  // Make sure unique indexes exist before tests that rely on them.
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
};

const clearDatabase = async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
};

const disconnect = async () => {
  await mongoose.disconnect();
};

module.exports = { describeDb, connect, clearDatabase, disconnect };
