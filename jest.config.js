/** @type {import("ts-jest").JestConfigWithTsJest} * */
export default {
  testEnvironment: "<rootDir>/jest.environment.js",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    "^.+.tsx?$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: {
          allowImportingTsExtensions: true,
        },
      },
    ],
  },
};
