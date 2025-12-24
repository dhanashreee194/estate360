import { Timestamp, FieldValue } from "firebase/firestore";

export type BookingStatus = "pending" | "confirmed" | "cancelled" | "expired";

export interface Booking {
  id: string;
  plotId: string;
  companyId: string;
  userId: string;
  userName: string;
  status: BookingStatus;
  paymentPlanId?: string;
  kycDocs?: {
    idProofUrl: string;
    addressProofUrl: string;
    photoUrl: string;
  };
  holdExpiresAt?: Timestamp;
  confirmedAt?: Timestamp;
  cancelledAt?: Timestamp;
  cancelledBy?: string;
  cancelledReason?: string;
  amount: number;
  currency: string;
  metadata?: Record<string, any>;
  createdAt: Timestamp | FieldValue;
  updatedAt: Timestamp | FieldValue;
}

export interface BookingRequest {
  plotId: string;
  paymentPlanId?: string;
  holdDurationHours?: number; // Default to system setting if not provided
}

export interface HoldRequest extends BookingRequest {
  holdDurationHours: number;
}

export interface ConfirmBookingRequest {
  bookingId: string;
  kycDocs: {
    idProofUrl: string;
    addressProofUrl: string;
    photoUrl: string;
  };
  paymentPlanId?: string;
}

export interface CancelBookingRequest {
  bookingId: string;
  reason?: string;
}

export interface BookingActivity {
  id: string;
  bookingId: string;
  type:
    | "hold_placed"
    | "hold_expired"
    | "booking_confirmed"
    | "booking_cancelled"
    | "payment_received";
  userId: string;
  userName: string;
  timestamp: Timestamp | FieldValue;
  metadata?: Record<string, any>;
}
