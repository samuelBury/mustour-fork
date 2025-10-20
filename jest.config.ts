import type { Config } from "jest";
import nextJest from "next/jest.js";

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: "./",
});

// Add any custom config to be passed to Jest
const config: Config = {
  testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
  moduleFileExtensions: ["ts", "tsx", "js", "jsx"],
  maxWorkers: 1, // Run tests serially to avoid database conflicts
  forceExit: true, // Force exit after all tests (integration tests use Firebase/external services)
  // Separate test environments for frontend and backend
  projects: [
    {
      displayName: "backend-unit",
      testEnvironment: "node",
      testMatch: ["**/__tests__/backend/**/*.test.ts"],
      testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
      testTimeout: 10000,
      setupFilesAfterEnv: [
        "<rootDir>/__tests__/setup/backend.setup.ts",
      ],
      moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
      },
      transform: {
        "^.+\\.(ts|tsx)$": [
          "ts-jest",
          {
            tsconfig: {
              jsx: "react-jsx",
            },
          },
        ],
      },
      maxWorkers: 1,
    },
    {
      displayName: "integration",
      testEnvironment: "node",
      testMatch: ["**/__tests__/company*.test.ts"],
      testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
      testTimeout: 30000, // Integration tests need more time
      setupFilesAfterEnv: [
        "<rootDir>/__tests__/setup/integration.setup.ts",
      ],
      moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
      },
      transform: {
        "^.+\\.(ts|tsx)$": [
          "ts-jest",
          {
            tsconfig: {
              jsx: "react-jsx",
            },
          },
        ],
      },
      maxWorkers: 1, // Integration tests must run serially
    },
    {
      displayName: "frontend",
      testEnvironment: "jest-environment-jsdom",
      testMatch: ["**/__tests__/**/*.test.tsx"],
      testPathIgnorePatterns: ["<rootDir>/.next/", "<rootDir>/node_modules/"],
      setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
      moduleNameMapper: {
        "^@/(.*)$": "<rootDir>/$1",
      },
      transform: {
        "^.+\\.(ts|tsx)$": [
          "ts-jest",
          {
            tsconfig: {
              jsx: "react-jsx",
            },
          },
        ],
      },
    },
  ],
};

// createJestConfig is exported this way to ensure that next/jest can load the Next.js config which is async
export default createJestConfig(config);
