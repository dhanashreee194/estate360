import * as functions from "firebase-functions";
import * as admin from "firebase-admin";
import { expireHolds } from "../services/bookingService";

const db = admin.firestore();

/**
 * Cloud Function to expire holds that have passed their expiration time
 * This should be scheduled to run every hour
 */
export const checkAndExpireHolds = functions.pubsub
  .schedule("every 1 hours")
  .onRun(async (context) => {
    try {
      await expireHolds();
      console.log("Successfully processed expired holds");
      return null;
    } catch (error) {
      console.error("Error processing expired holds:", error);
      throw error;
    }
  });

/**
 * Triggered when a booking is created to set up a document expiration
 */
export const onBookingCreated = functions.firestore
  .document("companies/{companyId}/bookings/{bookingId}")
  .onCreate(async (snapshot, context) => {
    const booking = snapshot.data();
    const { companyId, bookingId } = context.params;

    // Only process if this is a new hold
    if (booking.status !== "pending" || !booking.holdExpiresAt) {
      return null;
    }

    const expiresAt = booking.holdExpiresAt.toDate();

    // Schedule the hold expiration
    const expiresInMs = expiresAt.getTime() - Date.now();

    // If the hold has already expired, process it immediately
    if (expiresInMs <= 0) {
      return expireHolds(companyId);
    }

    // Otherwise, schedule the expiration
    const scheduledTime = new Date(Date.now() + expiresInMs);

    try {
      await db.collection("_scheduledTasks").add({
        type: "expireHold",
        bookingId,
        companyId,
        scheduledTime: admin.firestore.Timestamp.fromDate(scheduledTime),
        status: "scheduled",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

      return null;
    } catch (error) {
      console.error("Error scheduling hold expiration:", error);
      throw error;
    }
  });

/**
 * Process scheduled tasks (like hold expirations)
 */
export const processScheduledTasks = functions.pubsub
  .schedule("every 5 minutes")
  .onRun(async (context) => {
    const now = new Date();
    const tasksRef = db
      .collection("_scheduledTasks")
      .where("scheduledTime", "<=", now)
      .where("status", "==", "scheduled")
      .limit(100);

    const tasks = await tasksRef.get();

    const batch = db.batch();
    const promises: Promise<any>[] = [];

    tasks.forEach((doc) => {
      const task = doc.data();

      // Mark task as processing
      batch.update(doc.ref, { status: "processing" });

      // Process the task based on its type
      if (task.type === "expireHold") {
        const p = expireHolds(task.companyId)
          .then(() => {
            return doc.ref.update({
              status: "completed",
              processedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          })
          .catch((error) => {
            console.error(`Error processing task ${doc.id}:`, error);
            return doc.ref.update({
              status: "failed",
              error: error.message,
              processedAt: admin.firestore.FieldValue.serverTimestamp(),
            });
          });

        promises.push(p);
      }
    });

    await batch.commit();
    await Promise.all(promises);

    return null;
  });

/**
 * When a booking is confirmed, update the plot status
 */
export const onBookingConfirmed = functions.firestore
  .document("companies/{companyId}/bookings/{bookingId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const { companyId, bookingId } = context.params;

    // Only proceed if status changed to confirmed
    if (before.status === "confirmed" || after.status !== "confirmed") {
      return null;
    }

    try {
      const plotRef = db.doc(`companies/${companyId}/plots/${after.plotId}`);

      await db.runTransaction(async (transaction) => {
        // Verify plot is still on hold by this booking
        const plotDoc = await transaction.get(plotRef);
        if (!plotDoc.exists) {
          throw new Error("Plot not found");
        }

        const plot = plotDoc.data();
        if (plot.status !== "on_hold" || plot.bookingId !== bookingId) {
          throw new Error("Plot is not on hold by this booking");
        }

        // Update plot status to booked
        transaction.update(plotRef, {
          status: "booked",
          bookingId: bookingId,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // Log activity
        const activityRef = db
          .collection(`companies/${companyId}/bookings/${bookingId}/activities`)
          .doc();
        transaction.set(activityRef, {
          type: "booking_confirmed",
          userId: after.userId,
          userName: after.userName,
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          metadata: {
            paymentPlanId: after.paymentPlanId,
          },
        });
      });

      return null;
    } catch (error) {
      console.error("Error confirming booking:", error);
      throw error;
    }
  });

/**
 * When a booking is cancelled, update the plot status
 */
export const onBookingCancelled = functions.firestore
  .document("companies/{companyId}/bookings/{bookingId}")
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();
    const { companyId, bookingId } = context.params;

    // Only proceed if status changed to cancelled
    if (before.status === "cancelled" || after.status !== "cancelled") {
      return null;
    }

    try {
      const plotRef = db.doc(`companies/${companyId}/plots/${after.plotId}`);

      await db.runTransaction(async (transaction) => {
        // Get plot
        const plotDoc = await transaction.get(plotRef);
        if (!plotDoc.exists) {
          throw new Error("Plot not found");
        }

        const plot = plotDoc.data();

        // Only update if plot is currently on hold or booked by this booking
        if (plot.bookingId !== bookingId) {
          console.log("Plot is not associated with this booking, skipping");
          return;
        }

        // Update plot status back to available
        transaction.update(plotRef, {
          status: "available",
          bookingId: null,
          holdExpiresAt: null,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });

        // Log activity
        const activityRef = db
          .collection(`companies/${companyId}/bookings/${bookingId}/activities`)
          .doc();
        transaction.set(activityRef, {
          type: "booking_cancelled",
          userId: after.cancelledBy || "system",
          userName: after.cancelledBy ? "User" : "System",
          timestamp: admin.firestore.FieldValue.serverTimestamp(),
          metadata: {
            reason: after.cancelledReason,
            previousStatus: before.status,
          },
        });
      });

      return null;
    } catch (error) {
      console.error("Error cancelling booking:", error);
      throw error;
    }
  });
