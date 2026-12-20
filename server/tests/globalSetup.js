// Runs once before all tests.
// It starts a temporary in-memory MongoDB (downloaded automatically by
// "mongodb-memory-server" the first time) so tests NEVER touch your real database.
//
// If the in-memory server cannot start (for example no internet to download it),
// the database tests are skipped and a clear warning is printed.
//
// Advanced: set TEST_MONGO_URI_OVERRIDE to use your own throwaway MongoDB instead.
// For safety the database name in that URI must contain the word "test",
// because the tests delete all data in it.

module.exports = async () => {
  delete process.env.TEST_MONGO_URI;

  if (process.env.TEST_MONGO_URI_OVERRIDE) {
    const uri = process.env.TEST_MONGO_URI_OVERRIDE;
    const dbName = uri.split('/').pop().split('?')[0];
    if (!/test/i.test(dbName)) {
      throw new Error('Refusing to run tests: the database name in TEST_MONGO_URI_OVERRIDE must contain "test".');
    }
    process.env.TEST_MONGO_URI = uri;
    return;
  }

  try {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    global.__MONGOD__ = mongod;
    process.env.TEST_MONGO_URI = mongod.getUri('incidexa_test');
  } catch (err) {
    console.warn(
      '\n[tests] WARNING: could not start in-memory MongoDB, database tests will be SKIPPED.\n' +
        `[tests] Reason: ${err.message.split('\n')[0]}\n`
    );
  }
};
