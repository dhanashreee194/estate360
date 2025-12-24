import { createContext } from "react";

const mockUser = {
  uid: "test-user-123",
  email: "test@example.com",
  displayName: "Test User",
};

export const AuthContext = createContext({
  user: mockUser,
  loading: false,
  login: jest.fn(),
  signup: jest.fn(),
  logout: jest.fn(),
  resetPassword: jest.fn(),
  updateEmail: jest.fn(),
  updatePassword: jest.fn(),
});

export const useAuth = () => ({
  user: mockUser,
  loading: false,
  login: jest.fn(),
  signup: jest.fn(),
  logout: jest.fn(),
  resetPassword: jest.fn(),
  updateEmail: jest.fn(),
  updatePassword: jest.fn(),
});

export default AuthContext;
