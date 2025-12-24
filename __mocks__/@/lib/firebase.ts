// Mock Firebase configuration
export const db = {
  collection: jest.fn(),
  doc: jest.fn(),
};

export const auth = {
  currentUser: {
    uid: "test-user-123",
    email: "test@example.com",
    displayName: "Test User",
  },
  onAuthStateChanged: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
  createUserWithEmailAndPassword: jest.fn(),
  sendPasswordResetEmail: jest.fn(),
  updateProfile: jest.fn(),
};

export const app = {
  auth: () => auth,
  firestore: () => db,
};

export const initializeApp = jest.fn(() => app);
export const getAuth = jest.fn(() => auth);
export const getFirestore = jest.fn(() => db);
