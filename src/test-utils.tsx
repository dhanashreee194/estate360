import React, { ReactElement, ReactNode } from "react";
import { render, RenderOptions } from "@testing-library/react";
import { AuthProvider } from "@/context/AuthContext";
import "@testing-library/jest-dom";

const AllTheProviders = ({ children }: { children: ReactNode }) => {
  return <AuthProvider>{children}</AuthProvider>;
};

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from "@testing-library/react";
export { customRender as render };

// Mock the booking service
jest.mock("@/services/bookingService", () => ({
  placePlotOnHold: jest.fn(),
  confirmBooking: jest.fn(),
  cancelBooking: jest.fn(),
}));

// Mock the toast hook
jest.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}));

// Mock the auth context
export const mockUseAuth = () => ({
  user: {
    uid: "test-user-123",
    email: "test@example.com",
    displayName: "Test User",
  },
  loading: false,
  signIn: jest.fn(),
  signUp: jest.fn(),
  signOut: jest.fn(),
  resetPassword: jest.fn(),
  updateProfile: jest.fn(),
  updateEmail: jest.fn(),
  updatePassword: jest.fn(),
  sendEmailVerification: jest.fn(),
  confirmPasswordReset: jest.fn(),
  reauthenticate: jest.fn(),
  deleteAccount: jest.fn(),
});

// Mock the router
export const mockUseRouter = () => ({
  route: "/",
  pathname: "",
  query: {},
  asPath: "",
  push: jest.fn(),
  replace: jest.fn(),
  reload: jest.fn(),
  back: jest.fn(),
  prefetch: jest.fn(),
  beforePopState: jest.fn(),
  events: {
    on: jest.fn(),
    off: jest.fn(),
    emit: jest.fn(),
  },
  isFallback: false,
});
