// Runs once after all tests: stops the in-memory MongoDB if we started one.
module.exports = async () => {
  if (global.__MONGOD__) {
    await global.__MONGOD__.stop();
  }
};
