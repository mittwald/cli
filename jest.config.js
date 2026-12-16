/** @type {import("ts-jest").JestConfigWithTsJest} * */
export default {
  testEnvironment: "node",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  extensionsToTreatAsEsm: [".ts", ".tsx"],
  moduleNameMapper: {
    "(.+)\\.js": "$1",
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
