// Runs before every test file (see jest.config.js).
//
// Each test file gets its own throwaway MongoDB (mongodb-memory-server),
// started on 127.0.0.1 and deleted afterwards. The real .env is never
// loaded: tests import app.js, not server.js, so the Atlas MONGO_URI
// never reaches the test process.
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

// A dummy secret for signing test tokens only. Not a real credential.
process.env.JWT_SECRET = "test-only-jwt-secret-not-used-anywhere-else";

let mongoServer;

// Controllers log every handled error with console.error, which buries
// the test results. Silence logs unless TEST_LOGS=1 is set.
if (process.env.TEST_LOGS !== "1") {
  jest.spyOn(console, "error").mockImplementation(() => {});
  jest.spyOn(console, "log").mockImplementation(() => {});
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();

  // Safety net: refuse to run against anything but a local database
  const host = new URL(uri).hostname;
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error(`Refusing to run tests against non-local MongoDB: ${host}`);
  }

  // MongoDB driver 7 loads Node's "os" module with a dynamic import(),
  // which Jest's sandbox blocks (it needs --experimental-vm-modules).
  // The handshake then goes out without driver info and mongod rejects
  // it ("Missing required sub-document 'driver'"). Handing the driver
  // the os module directly skips that import. Tests only.
  await mongoose.connect(uri, { runtimeAdapters: { os: require("os") } });

  // Build the unique email index now, so duplicate checks behave
  // exactly like in production from the first test.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.syncIndexes())
  );
});

// Every test starts with empty collections. deleteMany (not dropping
// the database) keeps the indexes.
afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});
