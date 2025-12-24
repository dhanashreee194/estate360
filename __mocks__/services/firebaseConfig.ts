// Mock firebaseConfig
export const auth = {
  currentUser: {
    uid: "test-user-123",
    email: "test@example.com",
    displayName: "Test User",
  },
  onAuthStateChanged: jest.fn(),
  signInWithEmailAndPassword: jest.fn(),
  signOut: jest.fn(),
};

export const db = {
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  setDoc: jest.fn(),
  updateDoc: jest.fn(),
  deleteDoc: jest.fn(),
  addDoc: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  startAfter: jest.fn(),
  getDocs: jest.fn(),
  runTransaction: jest.fn(),
  batch: jest.fn(),
};

export const FieldValue = {
  serverTimestamp: jest.fn(),
  arrayUnion: jest.fn(),
  arrayRemove: jest.fn(),
  increment: jest.fn(),
};

export const Timestamp = {
  now: jest.fn(() => ({ seconds: 1609459200, nanoseconds: 0 })),
  fromDate: jest.fn(() => ({ seconds: 1609459200, nanoseconds: 0 })),
};

export default {
  auth,
  db,
  FieldValue,
  Timestamp,
};
