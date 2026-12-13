import nextJest from "next/jest";

const createJestConfig = nextJest({
  dir: "./",
});

const customJestConfig = {
  collectCoverage: false,
  coverageDirectory: "coverage",
  moduleDirectories: ["node_modules", "<rootDir>/"],
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/$1" },
  testMatch: ["**/?(*.)+(spec|test).[jt]s?(x)"],
  testEnvironment: "jest-environment-jsdom",
  setupFilesAfterEnv: ["./jest.setup.ts", "<rootDir>/test-server/mocks/prisma/singleton.ts"],
};

/** @type {import('jest').Config} */
async function jestConfig() {
  const nextJestConfig = await createJestConfig(customJestConfig)();
  return {
    ...nextJestConfig,
    // ESM で配られている依存（uuid・jose）は変換する。ほかの依存の中に入っている uuid（@azure/msal-node の下など）も対象にする
    transformIgnorePatterns: [`/node_modules/(?!(?:.+/node_modules/)?(?:${["uuid", "jose"].join("|")})/)`],
  };
}

export default jestConfig;
