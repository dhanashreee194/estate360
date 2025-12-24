// Mock Firebase app module
const mockApp = {
  name: "[DEFAULT]",
  options: {},
  automaticDataCollectionEnabled: false,
};

export const initializeApp = jest.fn(() => mockApp);
export const getApp = jest.fn(() => mockApp);
export const getApps = jest.fn(() => [mockApp]);

export default {
  initializeApp,
  getApp,
  getApps,
  deleteApp: jest.fn(),
  registerVersion: jest.fn(),
  setLogLevel: jest.fn(),
  onLog: jest.fn(),
  SDK_VERSION: "9.0.0",
};
