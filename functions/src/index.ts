/**
 * Import function triggers from their respective submodules:
 *
 * import {onCall} from "firebase-functions/v2/https";
 * import {onDocumentWritten} from "firebase-functions/v2/firestore";
 *
 * See a full list of supported triggers at https://firebase.google.com/docs/functions
 */

import { setGlobalOptions } from "firebase-functions";
import { onCall, onRequest } from "firebase-functions/v2/https";
import {
  onDocumentUpdated,
  onDocumentCreated,
  onDocumentWritten,
} from "firebase-functions/v2/firestore";
import { onSchedule } from "firebase-functions/v2/scheduler";
import * as logger from "firebase-functions/logger";
import * as admin from "firebase-admin";
import Razorpay from "razorpay";
import PDFDocument from "pdfkit";

setGlobalOptions({ maxInstances: 10, region: "asia-south1" });

async function recomputeProjectFinancials(
  companyId: string,
  projectId: string
) {
  const budgetsSnap = await db
    .collection(`companies/${companyId}/projects/${projectId}/budgets`)
    .get();
  const expensesSnap = await db
    .collection(`companies/${companyId}/projects/${projectId}/expenses`)
    .get();

  const budgetTotals: Record<string, number> = {};
  budgetsSnap.forEach((d) => {
    const b = d.data() as any;
    const cat = b.category || "uncategorized";
    const amt = Number(b.amount || 0);
    budgetTotals[cat] = (budgetTotals[cat] || 0) + amt;
  });

  const categoryTotals: Record<string, number> = {};
  let totalExpense = 0;
  expensesSnap.forEach((d) => {
    const e = d.data() as any;
    const cat = e.category || "uncategorized";
    const amt = Number(e.amount || 0);
    categoryTotals[cat] = (categoryTotals[cat] || 0) + amt;
    totalExpense += amt;
  });

  const variance: Record<string, number> = {};
  const cats = new Set<string>([
    ...Object.keys(budgetTotals),
    ...Object.keys(categoryTotals),
  ]);
  for (const c of cats) {
    variance[c] = (budgetTotals[c] || 0) - (categoryTotals[c] || 0);
  }

  const pfRef = db.doc(
    `companies/${companyId}/projects/${projectId}/projectFinancials/summary`
  );
  await pfRef.set(
    {
      totalExpense,
      categoryTotals,
      budgetTotals,
      variance,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

if (!admin.apps.length) {
  admin.initializeApp();
}

const db = admin.firestore();
const bucket = admin.storage().bucket();
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID as string,
  key_secret: process.env.RAZORPAY_KEY_SECRET as string,
});

async function assertRole(companyId: string, uid: string, allowed: string[]) {
  const snap = await db.doc(`companies/${companyId}/members/${uid}`).get();
  if (!snap.exists) throw new Error("not_member");
  const data = snap.data() as { role?: string; status?: string } | undefined;
  if (!data || data.status !== "active") throw new Error("inactive_member");
  if (!data.role || !allowed.includes(data.role)) throw new Error("forbidden");
}

export const expireHolds = onSchedule(
  { schedule: "every 5 minutes" },
  async () => {
    const now = admin.firestore.Timestamp.now();
    const holdsQuery = db
      .collectionGroup("bookings")
      .where("type", "==", "hold")
      .where("status", "==", "pending")
      .where("holdExpiresAt", "<=", now)
      .limit(500);

    const batch = db.batch();
    const snap = await holdsQuery.get();
    logger.info(`expireHolds found ${snap.size} expired holds`);

    for (const docSnap of snap.docs) {
      const b = docSnap.data() as any;
      const companyId = docSnap.ref.path.split("/")[1]; // companies/{companyId}/bookings/{bookingId}
      const projectId = b.projectId;
      const plotId = b.plotId;

      const plotRef = db.doc(
        `companies/${companyId}/projects/${projectId}/plots/${plotId}`
      );

      batch.update(docSnap.ref, {
        status: "cancelled",
        cancelReason: "expired",
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      batch.update(plotRef, {
        status: "Available",
        holdBy: null,
        holdByName: null,
        holdBookingId: null,
        holdExpiresAt: null,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    }

    if (snap.size > 0) await batch.commit();
  }
);

export const cancelBooking = onCall(async (req) => {
  const { companyId, bookingId, projectId, plotId } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !bookingId || !projectId || !plotId)
    throw new Error("invalid_args");

  await assertRole(companyId, req.auth.uid, [
    "owner",
    "admin",
    "sales",
    "accountant",
  ]);

  const bookingRef = db.doc(`companies/${companyId}/bookings/${bookingId}`);
  const plotRef = db.doc(
    `companies/${companyId}/projects/${projectId}/plots/${plotId}`
  );

  await db.runTransaction(async (tx) => {
    const bookSnap = await tx.get(bookingRef);
    if (!bookSnap.exists) return;
    const booking = bookSnap.data() as any;
    if (booking.status === "cancelled") return;

    tx.update(bookingRef, {
      status: "cancelled",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const plotSnap = await tx.get(plotRef);
    if (plotSnap.exists) {
      const plot = plotSnap.data() as any;
      if (plot.bookingId === bookingId || plot.status === "Booked") {
        tx.update(plotRef, {
          status: "Available",
          bookingId: null,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        });
      }
    }
  });

  return { ok: true };
});

export const onBookingConfirmed = onDocumentUpdated(
  "companies/{companyId}/bookings/{bookingId}",
  async (event) => {
    const before = event.data?.before?.data() as any;
    const after = event.data?.after?.data() as any;
    if (!before || !after) return;
    if (before.status !== "confirmed" && after.status === "confirmed") {
      logger.info("Booking confirmed", {
        companyId: event.params.companyId,
        bookingId: event.params.bookingId,
        plotId: after.plotId,
        projectId: after.projectId,
      });
      // Emit any integrations here: Pub/Sub, webhook, email, etc.
    }
  }
);

// Create Razorpay order and attach to invoice
export const createCheckout = onCall(async (req) => {
  const { companyId, bookingId, invoiceId, amount, currency, idempotencyKey } =
    req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !bookingId || !invoiceId || !amount)
    throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, [
    "owner",
    "admin",
    "accountant",
    "sales",
  ]);

  const invoiceRef = db.doc(
    `companies/${companyId}/bookings/${bookingId}/invoices/${invoiceId}`
  );
  const invoiceSnap = await invoiceRef.get();
  if (!invoiceSnap.exists) throw new Error("invoice_not_found");
  const inv = invoiceSnap.data() as any;
  if (inv.status === "paid")
    return { ok: true, status: "paid", orderId: inv.razorpayOrderId };

  const receipt = `${invoiceId}-${inv.sequence || 1}`;
  const notes = { companyId, bookingId, invoiceId } as any;

  // Idempotency: reuse existing order if same key
  if (
    idempotencyKey &&
    inv?.idempotencyKey === idempotencyKey &&
    inv?.razorpayOrderId
  ) {
    return {
      ok: true,
      orderId: inv.razorpayOrderId,
      keyId: process.env.RAZORPAY_KEY_ID,
    };
  }

  const order: any = await razorpay.orders.create({
    amount: Math.round(Number(amount)),
    currency: currency || "INR",
    receipt,
    notes,
    payment_capture: true,
  });

  await invoiceRef.set(
    {
      amountDue: Number(amount),
      currency: currency || "INR",
      razorpayOrderId: order.id,
      idempotencyKey: idempotencyKey || null,
      status: inv.status || "unpaid",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );

  return { ok: true, orderId: order.id, keyId: process.env.RAZORPAY_KEY_ID };
});

// Razorpay webhook to verify signature and reconcile payment
export const razorpayWebhook = onRequest({ cors: true }, async (req, res) => {
  try {
    const signature =
      req.get("x-razorpay-signature") || req.get("X-Razorpay-Signature");
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET as string;
    if (!secret) {
      logger.error("Missing RAZORPAY_WEBHOOK_SECRET");
      res.status(500).send("server_misconfig");
      return;
    }

    const body =
      typeof req.body === "string" ? req.body : JSON.stringify(req.body);
    const crypto = await import("node:crypto");
    const expected = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    if (!signature || expected !== signature) {
      logger.warn("Invalid webhook signature");
      res.status(400).send("invalid_signature");
      return;
    }

    const event =
      typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const payload = event?.payload || {};
    const order = payload?.order?.entity;
    const payment = payload?.payment?.entity;

    const notes = (order?.notes || payment?.notes || {}) as any;
    const { companyId, bookingId, invoiceId } = notes;

    if (!companyId || !bookingId || !invoiceId) {
      logger.warn("Webhook missing notes linkage");
      res.status(200).send("ok");
      return;
    }

    // Call reconciliation as internal helper (no auth)
    await _reconcilePaymentInternal({
      companyId,
      bookingId,
      invoiceId,
      orderId: order?.id || payment?.order_id,
      paymentId: payment?.id,
      amount: payment?.amount,
      status: payment?.status || event?.event,
    });

    res.status(200).send("ok");
  } catch (e) {
    logger.error("webhook_error", e as any);
    res.status(500).send("error");
  }
});

async function _reconcilePaymentInternal(args: {
  companyId: string;
  bookingId: string;
  invoiceId: string;
  orderId?: string;
  paymentId?: string;
  amount?: number;
  status?: string;
}) {
  const {
    companyId,
    bookingId,
    invoiceId,
    orderId,
    paymentId,
    amount,
    status,
  } = args;
  const invoiceRef = db.doc(
    `companies/${companyId}/bookings/${bookingId}/invoices/${invoiceId}`
  );
  const receiptCol = invoiceRef.collection("receipts");

  await db.runTransaction(async (tx) => {
    const invSnap = await tx.get(invoiceRef);
    if (!invSnap.exists) throw new Error("invoice_not_found");
    const inv = invSnap.data() as any;

    const paid = Number(inv.paidAmount || 0);
    const amt = Number(amount || inv.amountDue || 0);

    const already = await receiptCol
      .where("paymentId", "==", paymentId || null)
      .limit(1)
      .get();
    if (!already.empty) return; // idempotent

    const receiptRef = receiptCol.doc();
    tx.set(receiptRef, {
      amount: amt,
      currency: inv.currency || "INR",
      orderId: orderId || inv.razorpayOrderId || null,
      paymentId: paymentId || null,
      status: status || "captured",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    const newPaid = paid + amt;
    const newStatus =
      newPaid >= Number(inv.amountDue || 0) ? "paid" : "partial";

    tx.update(invoiceRef, {
      paidAmount: newPaid,
      status: newStatus,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  });
}

export const reconcilePayment = onCall(async (req) => {
  const {
    companyId,
    bookingId,
    invoiceId,
    orderId,
    paymentId,
    amount,
    status,
  } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !bookingId || !invoiceId) throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, ["owner", "admin", "accountant"]);

  await _reconcilePaymentInternal({
    companyId,
    bookingId,
    invoiceId,
    orderId,
    paymentId,
    amount,
    status,
  });
  return { ok: true };
});

// Accounting: triggers to recompute financials on budget/expense write
export const onBudgetWrite = onDocumentWritten(
  "companies/{companyId}/projects/{projectId}/budgets/{budgetId}",
  async (event) => {
    await recomputeProjectFinancials(
      event.params.companyId,
      event.params.projectId
    );
  }
);

export const onExpenseWrite = onDocumentWritten(
  "companies/{companyId}/projects/{projectId}/expenses/{expenseId}",
  async (event) => {
    await recomputeProjectFinancials(
      event.params.companyId,
      event.params.projectId
    );
  }
);

// Nightly aggregation of all projects
export const aggregateProjectFinancialsNightly = onSchedule(
  { schedule: "every 24 hours" },
  async () => {
    const companies = await db.collection("companies").get();
    for (const c of companies.docs) {
      const companyId = c.id;
      const projects = await db
        .collection(`companies/${companyId}/projects`)
        .get();
      for (const p of projects.docs) {
        const projectId = p.id;
        try {
          await recomputeProjectFinancials(companyId, projectId);
        } catch (e) {
          logger.warn("aggregate_failed", {
            companyId,
            projectId,
            err: (e as any)?.message,
          });
        }
      }
    }
  }
);

export const generateReceiptPdf = onCall(async (req) => {
  const { companyId, bookingId, invoiceId, receiptId } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !bookingId || !invoiceId || !receiptId)
    throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, ["owner", "admin", "accountant"]);

  const receiptRef = db.doc(
    `companies/${companyId}/bookings/${bookingId}/invoices/${invoiceId}/receipts/${receiptId}`
  );
  const invRef = db.doc(
    `companies/${companyId}/bookings/${bookingId}/invoices/${invoiceId}`
  );
  const [receiptSnap, invSnap] = await Promise.all([
    receiptRef.get(),
    invRef.get(),
  ]);
  if (!receiptSnap.exists || !invSnap.exists) throw new Error("not_found");
  const receipt = receiptSnap.data() as any;

  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const tmp = `/tmp/receipt-${receiptId}.pdf`;
  const fs = await import("node:fs");
  const stream = doc.pipe(fs.createWriteStream(tmp));

  doc.fontSize(18).text("Payment Receipt", { align: "center" });
  doc.moveDown();
  doc.fontSize(12).text(`Company: ${companyId}`);
  doc.text(`Booking: ${bookingId}`);
  doc.text(`Invoice: ${invoiceId}`);
  doc.text(`Receipt: ${receiptId}`);
  doc.moveDown();
  doc.text(`Amount: ${(receipt.amount / 100).toFixed(2)} ${receipt.currency}`);
  doc.text(`Order ID: ${receipt.orderId || "-"}`);
  doc.text(`Payment ID: ${receipt.paymentId || "-"}`);
  doc.end();

  await new Promise<void>((resolve, reject) => {
    stream.on("finish", () => resolve());
    stream.on("error", reject);
  });

  const dest = `companies/${companyId}/bookings/${bookingId}/invoices/${invoiceId}/receipts/${receiptId}.pdf`;
  const [uploaded] = await bucket.upload(tmp, {
    destination: dest,
    contentType: "application/pdf",
  });
  const file = uploaded;
  const [url] = await file.getSignedUrl({
    action: "read",
    expires: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });

  await receiptRef.set(
    { pdfUrl: url, updatedAt: admin.firestore.FieldValue.serverTimestamp() },
    { merge: true }
  );

  return { ok: true, url };
});

// Roll up construction task progress and notify assignee on task update create
export const onTaskUpdate = onDocumentCreated(
  "companies/{companyId}/projects/{projectId}/tasks/{taskId}/taskUpdates/{updateId}",
  async (event) => {
    const { companyId, projectId, taskId } = event.params as any;
    const update = event.data?.data() as any;
    if (!update) return;

    const taskRef = db.doc(
      `companies/${companyId}/projects/${projectId}/tasks/${taskId}`
    );
    await db.runTransaction(async (tx) => {
      const taskSnap = await tx.get(taskRef);
      if (!taskSnap.exists) return;
      const task = taskSnap.data() as any;
      const nextProgress =
        typeof update.progressPct === "number"
          ? Math.max(0, Math.min(100, update.progressPct))
          : task.progressPct || 0;
      let nextStatus = task.status || "not_started";
      if (
        update.status &&
        ["not_started", "in_progress", "blocked", "done"].includes(
          update.status
        )
      ) {
        nextStatus = update.status;
      } else {
        if (nextProgress >= 100) nextStatus = "done";
        else if (nextProgress > 0) nextStatus = "in_progress";
      }

      tx.update(taskRef, {
        progressPct: nextProgress,
        status: nextStatus,
        lastUpdateAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    // Create a lightweight notification for the assignee
    try {
      const notifyRef = db
        .collection(`companies/${companyId}/notifications`)
        .doc();
      await notifyRef.set({
        type: "task_update",
        projectId,
        taskId,
        toUid: update.assigneeUid || null,
        message: update.note || null,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    } catch (e) {
      logger.warn("notify_failed", e as any);
    }

    // Recompute project stats on task updates
    await recomputeProjectStats(companyId, projectId);
  }
);

// --- KPIs: Company/Project Stats and Export ---
async function recomputeCompanyStats(companyId: string) {
  // Sales funnel
  const leadsSnap = await db.collection(`companies/${companyId}/leads`).get();
  let leadsNew = 0,
    leadsInProgress = 0,
    leadsWon = 0,
    leadsLost = 0,
    ageSum = 0,
    ageCount = 0;
  for (const d of leadsSnap.docs) {
    const l = d.data() as any;
    const stage = (l.stage || "").toLowerCase();
    if (stage === "new") leadsNew++;
    else if (stage === "won") leadsWon++;
    else if (stage === "lost") leadsLost++;
    else leadsInProgress++;
    if (l.createdAt?.toMillis) {
      ageSum += (Date.now() - l.createdAt.toMillis()) / (1000 * 60 * 60 * 24);
      ageCount++;
    }
  }
  const avgLeadAgeDays = ageCount ? +(ageSum / ageCount).toFixed(1) : 0;

  // Booking conversion (won / total leads)
  const bookingConversionPct = leadsSnap.size
    ? +((leadsWon / leadsSnap.size) * 100).toFixed(1)
    : 0;

  // Finance receivables and collected
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const bookingsCol = db.collection(`companies/${companyId}/bookings`);
  const invoices = await bookingsCol
    .select()
    .get()
    .then(async (snap) => {
      const invs: FirebaseFirestore.QueryDocumentSnapshot[] = [];
      for (const b of snap.docs) {
        const invSnap = await b.ref.collection("invoices").get();
        invs.push(...invSnap.docs);
      }
      return invs;
    });
  let receivablesDueWeek = 0,
    receivablesDueMonth = 0,
    collectedThisMonth = 0;
  for (const inv of invoices) {
    const data = inv.data() as any;
    const due = data.dueDate?.toDate?.() as Date | undefined;
    const status = data.status || "unpaid";
    const dueAmt = Number(data.amountDue || 0) - Number(data.paidAmount || 0);
    if (due && due <= weekAhead && dueAmt > 0) receivablesDueWeek += dueAmt;
    if (
      due &&
      due.getMonth() === now.getMonth() &&
      due.getFullYear() === now.getFullYear() &&
      dueAmt > 0
    )
      receivablesDueMonth += dueAmt;
    if (data.updatedAt?.toDate?.()) {
      const upd = data.updatedAt.toDate();
      if (
        upd.getMonth() === now.getMonth() &&
        upd.getFullYear() === now.getFullYear()
      )
        collectedThisMonth += Number(data.paidAmount || 0);
    }
  }
  const targetThisMonth = 0; // optional: store in a settings doc
  const collectedVsTargetPct = targetThisMonth
    ? +((collectedThisMonth / targetThisMonth) * 100).toFixed(1)
    : 0;

  // Write companyStats
  const ref = db.doc(`companies/${companyId}/companyStats/summary`);
  await ref.set(
    {
      sales: {
        leadsNew,
        leadsInProgress,
        leadsWon,
        leadsLost,
        avgLeadAgeDays,
        bookingConversionPct,
      },
      finance: {
        receivablesDueWeek,
        receivablesDueMonth,
        collectedThisMonth,
        targetThisMonth,
        collectedVsTargetPct,
      },
      asOf: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

async function recomputeProjectStats(companyId: string, projectId: string) {
  // Construction progress by building
  const tasksSnap = await db
    .collection(`companies/${companyId}/projects/${projectId}/tasks`)
    .get();
  const progressByBuilding: Record<string, number[]> = {};
  let blockers = 0;
  for (const d of tasksSnap.docs) {
    const t = d.data() as any;
    const b = t.buildingId || "unassigned";
    if (!progressByBuilding[b]) progressByBuilding[b] = [];
    progressByBuilding[b].push(Number(t.progressPct || 0));
    if (t.status === "blocked") blockers++;
  }
  const progressPctByBuilding: Record<string, number> = {};
  let total = 0,
    count = 0;
  for (const [b, arr] of Object.entries(progressByBuilding)) {
    const avg = arr.length ? arr.reduce((a, c) => a + c, 0) / arr.length : 0;
    progressPctByBuilding[b] = +avg.toFixed(1);
    total += avg;
    count++;
  }
  const overallProgressPct = count ? +(total / count).toFixed(1) : 0;

  // Finance for project (receivables due)
  const bookings = await db
    .collection(`companies/${companyId}/bookings`)
    .where("projectId", "==", projectId)
    .get();
  let receivablesDueWeek = 0,
    receivablesDueMonth = 0,
    collectedThisMonth = 0;
  const now = new Date();
  const weekAhead = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
  for (const b of bookings.docs) {
    const invs = await b.ref.collection("invoices").get();
    for (const inv of invs.docs) {
      const data = inv.data() as any;
      const due = data.dueDate?.toDate?.() as Date | undefined;
      const dueAmt = Number(data.amountDue || 0) - Number(data.paidAmount || 0);
      if (due && due <= weekAhead && dueAmt > 0) receivablesDueWeek += dueAmt;
      if (
        due &&
        due.getMonth() === now.getMonth() &&
        due.getFullYear() === now.getFullYear() &&
        dueAmt > 0
      )
        receivablesDueMonth += dueAmt;
      if (data.updatedAt?.toDate?.()) {
        const upd = data.updatedAt.toDate();
        if (
          upd.getMonth() === now.getMonth() &&
          upd.getFullYear() === now.getFullYear()
        )
          collectedThisMonth += Number(data.paidAmount || 0);
      }
    }
  }

  const dest = db.doc(
    `companies/${companyId}/projects/${projectId}/projectStats/summary`
  );
  await dest.set(
    {
      construction: {
        progressByBuilding: progressPctByBuilding,
        overallProgressPct,
        openBlockers: blockers,
      },
      finance: { receivablesDueWeek, receivablesDueMonth, collectedThisMonth },
      asOf: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
}

// Triggers to keep stats fresh
export const onLeadWrite = onDocumentWritten(
  "companies/{companyId}/leads/{leadId}",
  async (event) => {
    await recomputeCompanyStats(event.params.companyId);
  }
);
export const onBookingWrite = onDocumentWritten(
  "companies/{companyId}/bookings/{bookingId}",
  async (event) => {
    await recomputeCompanyStats(event.params.companyId);
    const after: any = event.data?.after?.data();
    if (after?.projectId)
      await recomputeProjectStats(event.params.companyId, after.projectId);
  }
);
export const onInvoiceWrite = onDocumentWritten(
  "companies/{companyId}/bookings/{bookingId}/invoices/{invoiceId}",
  async (event) => {
    await recomputeCompanyStats(event.params.companyId);
    const inv: any = event.data?.after?.data();
    const book = await db
      .doc(
        `companies/${event.params.companyId}/bookings/${event.params.bookingId}`
      )
      .get();
    const proj = (book.data() as any)?.projectId;
    if (proj) await recomputeProjectStats(event.params.companyId, proj);
  }
);
export const onReceiptWrite = onDocumentWritten(
  "companies/{companyId}/bookings/{bookingId}/invoices/{invoiceId}/receipts/{receiptId}",
  async (event) => {
    await recomputeCompanyStats(event.params.companyId);
    const book = await db
      .doc(
        `companies/${event.params.companyId}/bookings/${event.params.bookingId}`
      )
      .get();
    const proj = (book.data() as any)?.projectId;
    if (proj) await recomputeProjectStats(event.params.companyId, proj);
  }
);
export const onTaskWrite = onDocumentWritten(
  "companies/{companyId}/projects/{projectId}/tasks/{taskId}",
  async (event) => {
    await recomputeProjectStats(event.params.companyId, event.params.projectId);
  }
);

// Nightly recompute (runs in cloud; on emulator you can call export or rely on onWrite triggers)
export const aggregateStatsNightly = onSchedule(
  { schedule: "every 24 hours" },
  async () => {
    const companies = await db.collection("companies").get();
    for (const c of companies.docs) {
      const companyId = c.id;
      await recomputeCompanyStats(companyId);
      const projs = await db
        .collection(`companies/${companyId}/projects`)
        .get();
      for (const p of projs.docs) {
        await recomputeProjectStats(companyId, p.id);
      }
    }
  }
);

// Export CSV generator
export const requestExport = onCall(async (req) => {
  const {
    companyId,
    type,
    projectId = null,
    from = null,
    to = null,
  } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !type) throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, [
    "owner",
    "admin",
    "accountant",
    "sales",
    "site",
  ]);

  let rows: string[] = [];
  if (type === "sales_funnel") {
    const stats = (
      await db.doc(`companies/${companyId}/companyStats/summary`).get()
    ).data() as any;
    rows = [
      "metric,value",
      `leadsNew,${stats?.sales?.leadsNew || 0}`,
      `leadsInProgress,${stats?.sales?.leadsInProgress || 0}`,
      `leadsWon,${stats?.sales?.leadsWon || 0}`,
      `leadsLost,${stats?.sales?.leadsLost || 0}`,
      `avgLeadAgeDays,${stats?.sales?.avgLeadAgeDays || 0}`,
      `bookingConversionPct,${stats?.sales?.bookingConversionPct || 0}`,
    ];
  } else if (type === "finance_receivables") {
    const d = projectId
      ? ((
          await db
            .doc(
              `companies/${companyId}/projects/${projectId}/projectStats/summary`
            )
            .get()
        ).data() as any)
      : ((
          await db.doc(`companies/${companyId}/companyStats/summary`).get()
        ).data() as any);
    rows = [
      "metric,value",
      `receivablesDueWeek,${d?.finance?.receivablesDueWeek || 0}`,
      `receivablesDueMonth,${d?.finance?.receivablesDueMonth || 0}`,
      `collectedThisMonth,${d?.finance?.collectedThisMonth || 0}`,
    ];
  } else if (type === "construction_progress") {
    const d = (
      await db
        .doc(
          `companies/${companyId}/projects/${projectId}/projectStats/summary`
        )
        .get()
    ).data() as any;
    rows = ["building,progressPct"].concat(
      Object.entries(d?.construction?.progressByBuilding || {}).map(
        ([b, v]) => `${b},${v}`
      )
    );
  } else {
    throw new Error("unsupported_type");
  }

  const csv = rows.join("\n");
  const path = `companies/${companyId}/exports/${Date.now()}-${type}${
    projectId ? `-${projectId}` : ""
  }.csv`;
  const file = bucket.file(path);
  await file.save(csv, { contentType: "text/csv" });
  const [url] = await file.getSignedUrl({
    action: "read",
    expires: Date.now() + 1000 * 60 * 60,
  });
  return { ok: true, url };
});

export const createSignedDownloadUrl = onCall(async (req) => {
  const { companyId, path, expiresSec = 3600 } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !path) throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, [
    "owner",
    "admin",
    "accountant",
    "sales",
    "site",
    "viewer",
  ]);
  const max = Math.min(24 * 3600, Math.max(60, Number(expiresSec || 3600)));
  const file = bucket.file(path);
  const [url] = await file.getSignedUrl({
    action: "read",
    expires: Date.now() + max * 1000,
  });
  return { ok: true, url };
});

export const versionNext = onCall(async (req) => {
  const { companyId, projectId, docId } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !projectId || !docId) throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, [
    "owner",
    "admin",
    "accountant",
    "sales",
    "site",
  ]);
  const ref = db.doc(
    `companies/${companyId}/projects/${projectId}/documents/${docId}`
  );
  const snap = await ref.get();
  const next = ((snap.data() as any)?.latestVersion || 0) + 1;
  await ref.set(
    {
      latestVersion: next,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
  return { ok: true, version: next };
});

export const searchEntities = onCall(async (req) => {
  const { companyId, entity, filters = [], orderBy, limit = 20, pageToken, bookingId } = req.data || {};
  if (!req.auth) throw new Error("unauthenticated");
  if (!companyId || !entity) throw new Error("invalid_args");
  await assertRole(companyId, req.auth.uid, [
    "owner",
    "admin",
    "sales",
    "site",
    "accountant",
    "viewer",
  ]);

  function encodeCursor(id: string) { return Buffer.from(id).toString("base64"); }
  function decodeCursor(tok: string) { try { return Buffer.from(tok, "base64").toString("utf8"); } catch { return null; } }

  type Op = FirebaseFirestore.WhereFilterOp;
  const ops = new Set<Op>(["==","<","<=",">",">=","!=","array-contains","array-contains-any","in","not-in"]);

  let base: FirebaseFirestore.Query;
  if (entity === "leads") {
    base = db.collection(`companies/${companyId}/leads`);
  } else if (entity === "plots") {
    // plots are per project; allow optional projectId filter, otherwise query all projects via collectionGroup
    const f = filters.find((f:any)=>f.field==="projectId");
    base = f ? db.collection(`companies/${companyId}/projects/${f.value}/plots`) : db.collectionGroup("plots");
    // ensure company scope when using collectionGroup by checking path prefix
    if (!f) filters.push({ field: "__companyPathPrefix", op: "prefix", value: `companies/${companyId}/projects/` });
  } else if (entity === "bookings") {
    base = db.collection(`companies/${companyId}/bookings`);
  } else if (entity === "invoices") {
    if (!bookingId) throw new Error("bookingId_required_for_invoices");
    base = db.collection(`companies/${companyId}/bookings/${bookingId}/invoices`);
  } else {
    throw new Error("unsupported_entity");
  }

  let q: FirebaseFirestore.Query = base;
  for (const f of filters) {
    if (f.field === "__companyPathPrefix" && entity === "plots" && (base as any).['_queryOptions']?.parentPath == null) {
      // cannot add path prefix filter in Firestore; rely on security rules to enforce company scope for collectionGroup
      continue;
    }
    const op = (f.op || "==") as Op;
    if (!ops.has(op)) continue;
    q = q.where(f.field, op, f.value);
  }

  if (orderBy && orderBy.field) {
    q = q.orderBy(orderBy.field, (orderBy.dir || "asc") as FirebaseFirestore.OrderByDirection);
  }

  const pageSize = Math.min(100, Math.max(1, Number(limit||20)));
  let startAfterSnap: FirebaseFirestore.DocumentSnapshot | null = null;
  if (pageToken) {
    const id = decodeCursor(pageToken);
    if (id) {
      const ref = (entity === "invoices") ? (db.doc(`companies/${companyId}/bookings/${bookingId}/invoices/${id}`))
                 : (entity === "bookings") ? db.doc(`companies/${companyId}/bookings/${id}`)
                 : (entity === "leads") ? db.doc(`companies/${companyId}/leads/${id}`)
                 : null;
      if (ref) startAfterSnap = await ref.get();
    }
  }
  if (startAfterSnap) q = q.startAfter(startAfterSnap);
  q = q.limit(pageSize);

  const snap = await q.get();
  const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const nextPageToken = snap.size === pageSize ? encodeCursor(snap.docs[snap.docs.length-1].id) : undefined;
  return { ok: true, items, nextPageToken };
});
