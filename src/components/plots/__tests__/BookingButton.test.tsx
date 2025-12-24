import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { BookingButton } from "../BookingButton";
import { useAuth } from "@/context/AuthContext";
import { placePlotOnHold } from "@/services/bookingService";

// Mock all the required modules
jest.mock("@/context/AuthContext");
jest.mock("@/services/bookingService");

// Mock the toast functionality
const mockToast = jest.fn();

// Mock the modules first to avoid hoisting issues
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, variant, className }: any) => (
    <button
      onClick={onClick}
      disabled={disabled}
      data-variant={variant}
      className={className}
      data-testid="mock-button"
    >
      {children}
    </button>
  ),
}));

jest.mock("lucide-react", () => ({
  Loader2: () => <span data-testid="loader-icon">Loading...</span>,
  Clock: () => <span data-testid="clock-icon">⏱️</span>,
  CheckCircle: () => <span data-testid="check-icon">✅</span>,
}));

jest.mock("@/components/ui/use-toast", () => ({
  useToast: () => ({
    toast: mockToast,
  }),
}));

describe("BookingButton", () => {
  const mockPlacePlotOnHold = placePlotOnHold as jest.Mock;
  const mockUseAuth = useAuth as jest.Mock;
  const onStatusChange = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();

    // Default mock implementations
    mockUseAuth.mockReturnValue({
      user: {
        uid: "test-user-123",
        email: "test@example.com",
        displayName: "Test User",
      },
      loading: false,
    });
  });

  it("renders Place Hold button when plot is available", () => {
    render(
      <BookingButton
        plotId="plot-123"
        plotPrice={1000000}
        currentStatus="available"
        onStatusChange={onStatusChange}
      />
    );

    expect(screen.getByText("Place Hold (24h)")).toBeInTheDocument();
  });

  it("calls placePlotOnHold when Place Hold button is clicked", async () => {
    mockPlacePlotOnHold.mockResolvedValueOnce({ bookingId: "booking-123" });

    render(
      <BookingButton
        plotId="plot-123"
        plotPrice={1000000}
        currentStatus="available"
        onStatusChange={onStatusChange}
      />
    );

    const button = screen.getByText("Place Hold (24h)");
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockPlacePlotOnHold).toHaveBeenCalledWith(
        {
          plotId: "plot-123",
          holdDurationHours: 24,
        },
        "test-user-123",
        "Test User"
      );
      expect(onStatusChange).toHaveBeenCalled();
    });
  });

  it("shows loading state when placing hold", () => {
    mockPlacePlotOnHold.mockImplementationOnce(() => new Promise(() => {}));

    render(
      <BookingButton
        plotId="plot-123"
        plotPrice={1000000}
        currentStatus="available"
        onStatusChange={onStatusChange}
      />
    );

    const button = screen.getByText("Place Hold (24h)");
    fireEvent.click(button);

    expect(screen.getByTestId("loader-icon")).toBeInTheDocument();
  });
});
