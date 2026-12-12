// Jest configuration for the DevDesk API tests.
module.exports = {
  // Plain Node, no browser globals
  testEnvironment: "node",

  // Only files in tests/ ending in .test.js are test files
  testMatch: ["<rootDir>/tests/**/*.test.js"],

  // Runs before every test file: test env vars + in-memory MongoDB
  setupFilesAfterEnv: ["<rootDir>/tests/setup.js"],

  // The very first run downloads the mongod binary, which can be slow
  testTimeout: 60000
};
