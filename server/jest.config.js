module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  // The in-memory MongoDB makes tests slower than plain unit tests.
  testTimeout: 30000,
};
