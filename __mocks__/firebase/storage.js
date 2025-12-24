// Mock Firebase Storage
const mockStorage = {
  ref: jest.fn().mockReturnThis(),
  child: jest.fn().mockReturnThis(),
  put: jest.fn(),
  getDownloadURL: jest.fn(),
  delete: jest.fn(),
};

export const getStorage = jest.fn(() => mockStorage);

export const ref = jest.fn().mockReturnThis();
export const uploadBytes = jest.fn();
export const getDownloadURL = jest.fn();
export const deleteObject = jest.fn();

export default {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
};
