import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  query,
  getDocs,
  writeBatch,
  FieldValue,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
  Booking,
  BookingStatus,
  BookingRequest,
  HoldRequest,
  ConfirmBookingRequest,
  CancelBookingRequest,
  BookingActivity,
} from "@/types/booking";
import { v4 as uuidv4 } from "uuid";
import { DEFAULT_COMPANY_ID } from "@/config/constants";

const BOOKINGS_COLLECTION = "bookings";
const BOOKING_ACTIVITY_COLLECTION = "bookingActivities";
const PLOTS_COLLECTION = "plots";
const HOLD_EXPIRY_HOURS = 24; // Default hold duration in hours

const getBookingsCollection = (companyId: string = DEFAULT_COMPANY_ID) =>
  collection(db, "companies", companyId, BOOKINGS_COLLECTION);

const getBookingDoc = (
  bookingId: string,
  companyId: string = DEFAULT_COMPANY_ID
) => doc(db, "companies", companyId, BOOKINGS_COLLECTION, bookingId);

const getPlotDoc = (plotId: string, companyId: string = DEFAULT_COMPANY_ID) =>
  doc(db, "companies", companyId, PLOTS_COLLECTION, plotId);

const getBookingActivitiesCollection = (
  bookingId: string,
  companyId: string = DEFAULT_COMPANY_ID
) =>
  collection(
    db,
    "companies",
    companyId,
    BOOKING_ACTIVITY_COLLECTION,
    bookingId,
    "activities"
  );

export const placePlotOnHold = async (
  request: HoldRequest,
  userId: string,
  userName: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<Booking> => {
  const { plotId, holdDurationHours = HOLD_EXPIRY_HOURS } = request;
  const bookingId = uuidv4();
  const now = serverTimestamp() as FieldValue;
  const holdExpiresAt = new Date();
  holdExpiresAt.setHours(holdExpiresAt.getHours() + holdDurationHours);

  const booking: Omit<Booking, "id"> = {
    plotId,
    companyId,
    userId,
    userName,
    status: "pending",
    amount: 0, // Will be set based on plot price
    currency: "INR",
    holdExpiresAt: Timestamp.fromDate(holdExpiresAt),
    createdAt: now,
    updatedAt: now,
  };

  return runTransaction(db, async (transaction) => {
    // 1. Check if plot is available
    const plotRef = getPlotDoc(plotId, companyId);
    const plotDoc = await transaction.get(plotRef);

    if (!plotDoc.exists()) {
      throw new Error("Plot not found");
    }

    const plotData = plotDoc.data();

    // 2. Check if plot is already booked or on hold
    if (plotData.status !== "available") {
      throw new Error("Plot is not available for booking");
    }

    // 3. Update plot status to on_hold
    transaction.update(plotRef, {
      status: "on_hold",
      holdExpiresAt: Timestamp.fromDate(holdExpiresAt),
      updatedAt: now,
    });

    // 4. Create booking record
    const bookingRef = doc(getBookingsCollection(companyId), bookingId);
    transaction.set(bookingRef, booking);

    // 5. Log activity
    const activityRef = doc(
      getBookingActivitiesCollection(bookingId, companyId)
    );
    const activity: Omit<BookingActivity, "id"> = {
      bookingId,
      type: "hold_placed",
      userId,
      userName,
      timestamp: now,
      metadata: {
        holdDurationHours,
        expiresAt: holdExpiresAt.toISOString(),
      },
    };
    transaction.set(activityRef, activity);

    return { id: bookingId, ...booking } as Booking;
  });
};

export const confirmBooking = async (
  request: ConfirmBookingRequest,
  userId: string,
  userName: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<Booking> => {
  const { bookingId, kycDocs, paymentPlanId } = request;
  const now = serverTimestamp() as FieldValue;

  return runTransaction(db, async (transaction) => {
    // 1. Get booking
    const bookingRef = getBookingDoc(bookingId, companyId);
    const bookingDoc = await transaction.get(bookingRef);

    if (!bookingDoc.exists()) {
      throw new Error("Booking not found");
    }

    const booking = bookingDoc.data() as Booking;

    // 2. Check if booking is still valid
    if (booking.status !== "pending") {
      throw new Error("Booking is no longer valid");
    }

    // 3. Update booking status to confirmed
    const updates: Partial<Booking> = {
      status: "confirmed",
      kycDocs,
      paymentPlanId,
      confirmedAt: now,
      updatedAt: now,
    };

    transaction.update(bookingRef, updates);

    // 4. Update plot status to booked
    const plotRef = getPlotDoc(booking.plotId, companyId);
    transaction.update(plotRef, {
      status: "booked",
      bookingId: bookingId,
      updatedAt: now,
    });

    // 5. Log activity
    const activityRef = doc(
      getBookingActivitiesCollection(bookingId, companyId)
    );
    const activity: Omit<BookingActivity, "id"> = {
      bookingId,
      type: "booking_confirmed",
      userId,
      userName,
      timestamp: now,
      metadata: {
        paymentPlanId,
      },
    };
    transaction.set(activityRef, activity);

    return { ...booking, ...updates, id: bookingId };
  });
};

export const cancelBooking = async (
  request: CancelBookingRequest,
  userId: string,
  userName: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<void> => {
  const { bookingId, reason } = request;
  const now = serverTimestamp() as FieldValue;

  return runTransaction(db, async (transaction) => {
    // 1. Get booking
    const bookingRef = getBookingDoc(bookingId, companyId);
    const bookingDoc = await transaction.get(bookingRef);

    if (!bookingDoc.exists()) {
      throw new Error("Booking not found");
    }

    const booking = bookingDoc.data() as Booking;

    // 2. Only allow cancelling pending or confirmed bookings
    if (!["pending", "confirmed"].includes(booking.status)) {
      throw new Error(`Cannot cancel booking with status: ${booking.status}`);
    }

    // 3. Update booking status to cancelled
    transaction.update(bookingRef, {
      status: "cancelled",
      cancelledAt: now,
      cancelledBy: userId,
      cancelledReason: reason,
      updatedAt: now,
    });

    // 4. Update plot status back to available
    const plotRef = getPlotDoc(booking.plotId, companyId);
    transaction.update(plotRef, {
      status: "available",
      bookingId: null,
      holdExpiresAt: null,
      updatedAt: now,
    });

    // 5. Log activity
    const activityRef = doc(
      getBookingActivitiesCollection(bookingId, companyId)
    );
    const activity: Omit<BookingActivity, "id"> = {
      bookingId,
      type: "booking_cancelled",
      userId,
      userName,
      timestamp: now,
      metadata: {
        reason,
        previousStatus: booking.status,
      },
    };
    transaction.set(activityRef, activity);
  });
};

export const expireHolds = async (
  companyId: string = DEFAULT_COMPANY_ID
): Promise<void> => {
  const now = Timestamp.now();
  const batch = writeBatch(db);

  // Find all pending bookings with expired holds
  const q = query(
    getBookingsCollection(companyId),
    where("status", "==", "pending"),
    where("holdExpiresAt", "<=", now)
  );

  const querySnapshot = await getDocs(q);

  for (const doc of querySnapshot.docs) {
    const booking = { id: doc.id, ...doc.data() } as Booking;

    // Update booking status to expired
    const bookingRef = getBookingDoc(booking.id, companyId);
    batch.update(bookingRef, {
      status: "expired",
      updatedAt: serverTimestamp(),
    });

    // Update plot status back to available
    const plotRef = getPlotDoc(booking.plotId, companyId);
    batch.update(plotRef, {
      status: "available",
      holdExpiresAt: null,
      updatedAt: serverTimestamp(),
    });

    // Log activity
    const activityRef = doc(
      getBookingActivitiesCollection(booking.id, companyId)
    );
    const activity: Omit<BookingActivity, "id"> = {
      bookingId: booking.id,
      type: "hold_expired",
      userId: "system",
      userName: "System",
      timestamp: serverTimestamp(),
      metadata: {
        expiredAt: now.toDate().toISOString(),
      },
    };
    batch.set(activityRef, activity);
  }

  await batch.commit();
};

export const getBooking = async (
  bookingId: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<Booking | null> => {
  const doc = await getDoc(getBookingDoc(bookingId, companyId));
  return doc.exists() ? ({ id: doc.id, ...doc.data() } as Booking) : null;
};

export const getBookingsByUser = async (
  userId: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<Booking[]> => {
  const q = query(
    getBookingsCollection(companyId),
    where("userId", "==", userId),
    orderBy("createdAt", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Booking));
};

export const getBookingActivities = async (
  bookingId: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<BookingActivity[]> => {
  const q = query(
    getBookingActivitiesCollection(bookingId, companyId),
    orderBy("timestamp", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(
    (doc) => ({ id: doc.id, ...doc.data() } as BookingActivity)
  );
};
