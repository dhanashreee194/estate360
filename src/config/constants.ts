// Default company ID for the application
export const DEFAULT_COMPANY_ID = "O7zUWEz8Z3d4PPs2hslH";

// Booking statuses
export const BOOKING_STATUS = {
  AVAILABLE: "available",
  ON_HOLD: "on_hold",
  BOOKED: "booked",
  CANCELLED: "cancelled",
} as const;

// Booking activity types
export const BOOKING_ACTIVITY_TYPE = {
  HOLD_PLACED: "hold_placed",
  HOLD_EXPIRED: "hold_expired",
  BOOKING_CONFIRMED: "booking_confirmed",
  BOOKING_CANCELLED: "booking_cancelled",
  PAYMENT_RECEIVED: "payment_received",
  DOCUMENTS_UPLOADED: "documents_uploaded",
} as const;

// Hold duration in milliseconds (24 hours)
export const HOLD_DURATION_MS = 24 * 60 * 60 * 1000;

// Firebase collections
export const COLLECTIONS = {
  BOOKINGS: "bookings",
  BOOKING_ACTIVITIES: "bookingActivities",
  PLOTS: "plots",
  COMPANIES: "companies",
  USERS: "users",
} as const;
