/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "jsdom",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
    "^@/lib/firebase$": "<rootDir>/__mocks__/firebase.ts",
    "^firebase/app$": "<rootDir>/__mocks__/firebase/app.js",
    "firebase/firestore": "<rootDir>/__mocks__/firebase/firestore.js",
    "firebase/auth": "<rootDir>/__mocks__/firebase/auth.js",
    "^@/services/firebaseConfig$":
      "<rootDir>/__mocks__/services/firebaseConfig.ts",
    "^uuid$": "<rootDir>/__mocks__/uuid.js",
    "^\\.(css|less|scss|sass)$": "identity-obj-proxy",
  },
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testPathIgnorePatterns: ["/node_modules/"],
  modulePathIgnorePatterns: [
    "<rootDir>/.next/",
    "<rootDir>/functions/",
    "<rootDir>/realestate/",
  ],
  transformIgnorePatterns: [
    "/node_modules/(?!(@mui|@babel|@emotion|@testing-library|firebase|uuid)/)",
  ],
  transform: {
    "^.+\\.(ts|tsx|js|jsx)$": [
      "ts-jest",
      {
        useESM: true,
        tsconfig: "tsconfig.test.json",
        astTransformers: {
          before: [
            {
              path: "node_modules/ts-jest-mock-import-meta",
              options: {
                metaObjectReplacement: {
                  env: {
                    VITE_FIREBASE_API_KEY: "test-api-key",
                    VITE_FIREBASE_AUTH_DOMAIN: "test.firebaseapp.com",
                    VITE_FIREBASE_PROJECT_ID: "test-project",
                    VITE_FIREBASE_STORAGE_BUCKET: "test.appspot.com",
                    VITE_FIREBASE_MESSAGING_SENDER_ID: "1234567890",
                    VITE_FIREBASE_APP_ID: "1:1234567890:web:abc123",
                  },
                },
              },
            },
          ],
        },
      },
    ],
  },
  globals: {
    "ts-jest": {
      tsconfig: "tsconfig.test.json",
      useESM: true,
    },
  },
  extensionsToTreatAsEsm: [".ts", ".tsx"],
};
