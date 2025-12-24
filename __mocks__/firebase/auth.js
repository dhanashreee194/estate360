// Mock Firebase Auth module
const mockUser = {
  uid: "test-user-123",
  email: "test@example.com",
  displayName: "Test User",
  emailVerified: true,
  getIdToken: jest.fn(() => Promise.resolve("mock-token")),
  reload: jest.fn(() => Promise.resolve()),
};

const mockAuth = {
  currentUser: mockUser,
  signInWithEmailAndPassword: jest.fn(() =>
    Promise.resolve({ user: mockUser })
  ),
  createUserWithEmailAndPassword: jest.fn(() =>
    Promise.resolve({ user: mockUser })
  ),
  signInWithPopup: jest.fn(() => Promise.resolve({ user: mockUser })),
  signOut: jest.fn(() => Promise.resolve()),
  sendPasswordResetEmail: jest.fn(() => Promise.resolve()),
  confirmPasswordReset: jest.fn(() => Promise.resolve()),
  verifyPasswordResetCode: jest.fn(() => Promise.resolve("test@example.com")),
  applyActionCode: jest.fn(() => Promise.resolve()),
  onAuthStateChanged: jest.fn((callback) => {
    callback(mockUser);
    return jest.fn(); // Return unsubscribe function
  }),
  sendEmailVerification: jest.fn(() => Promise.resolve()),
  updateProfile: jest.fn(() => Promise.resolve()),
  updateEmail: jest.fn(() => Promise.resolve()),
  updatePassword: jest.fn(() => Promise.resolve()),
  signInWithCredential: jest.fn(() => Promise.resolve({ user: mockUser })),
  GoogleAuthProvider: jest.fn().mockImplementation(() => ({
    addScope: jest.fn(),
    setCustomParameters: jest.fn(),
  })),
  FacebookAuthProvider: jest.fn().mockImplementation(() => ({
    addScope: jest.fn(),
    setCustomParameters: jest.fn(),
  })),
  GithubAuthProvider: jest.fn().mockImplementation(() => ({
    addScope: jest.fn(),
    setCustomParameters: jest.fn(),
  })),
  OAuthProvider: jest.fn().mockImplementation(() => ({
    addScope: jest.fn(),
    setCustomParameters: jest.fn(),
  })),
};

// Mock getAuth
export const getAuth = jest.fn(() => mockAuth);

export const signInWithEmailAndPassword = mockAuth.signInWithEmailAndPassword;
export const createUserWithEmailAndPassword =
  mockAuth.createUserWithEmailAndPassword;
export const signInWithPopup = mockAuth.signInWithPopup;
export const signOut = mockAuth.signOut;
export const sendPasswordResetEmail = mockAuth.sendPasswordResetEmail;
export const confirmPasswordReset = mockAuth.confirmPasswordReset;
export const verifyPasswordResetCode = mockAuth.verifyPasswordResetCode;
export const applyActionCode = mockAuth.applyActionCode;
export const onAuthStateChanged = mockAuth.onAuthStateChanged;
export const sendEmailVerification = mockAuth.sendEmailVerification;
export const updateProfile = mockAuth.updateProfile;
export const updateEmail = mockAuth.updateEmail;
export const updatePassword = mockAuth.updatePassword;

export const GoogleAuthProvider = mockAuth.GoogleAuthProvider;
export const FacebookAuthProvider = mockAuth.FacebookAuthProvider;
export const GithubAuthProvider = mockAuth.GithubAuthProvider;
export const OAuthProvider = mockAuth.OAuthProvider;

export default {
  getAuth,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  verifyPasswordResetCode,
  applyActionCode,
  onAuthStateChanged,
  sendEmailVerification,
  updateProfile,
  updateEmail,
  updatePassword,
  GoogleAuthProvider,
  FacebookAuthProvider,
  GithubAuthProvider,
  OAuthProvider,
};
