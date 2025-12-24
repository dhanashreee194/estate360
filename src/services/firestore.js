import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  query,
  where,
  setDoc,
  runTransaction,
  Timestamp,
  collectionGroup,
  documentId,
} from "firebase/firestore";
import { db, storage } from "./firebaseConfig";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "firebase/storage";

const COMPANIES_COLLECTION = "companies";
const PROJECTS_COLLECTION = "projects";
const BOOKINGS_COLLECTION = "bookings";
const LEADS_COLLECTION = "leads";
const LEAD_ACTIVITY_COLLECTION = "leadActivity";
const HOLD_DURATION_HOURS_DEFAULT = 4;

// Accounting
const BUDGETS_COLLECTION = "budgets";
const EXPENSES_COLLECTION = "expenses";

import { getFunctions, httpsCallable } from "firebase/functions";
import { app } from "./firebaseConfig"; // export app from firebaseConfig.js if not already
const functions = getFunctions(app);

export const requestExportCallable = async (companyId, payload) => {
  try {
    const fn = httpsCallable(functions, "requestExport");
    const res = await fn({ companyId, ...payload });
    return res?.data || null;
  } catch (e) {
    console.error("requestExportCallable failed", e);
    throw e;
  }
};

// Company KPIs summary; if a Cloud Function exists use it, otherwise return minimal shape
export const getCompanyStats = async (companyId) => {
  try {
    const fn = httpsCallable(functions, "getCompanyStats");
    const res = await fn({ companyId });
    return res?.data || {};
  } catch (e) {
    // Fallback minimal structure to prevent UI crashes
    console.warn(
      "getCompanyStats callable missing; returning stub",
      e?.message || e
    );
    return {
      sales: {
        leadsNew: 0,
        leadsInProgress: 0,
        leadsWon: 0,
        leadsLost: 0,
        avgLeadAgeDays: 0,
        bookingConversionPct: 0,
      },
      finance: {
        receivablesDueWeek: 0,
        receivablesDueMonth: 0,
        collectedThisMonth: 0,
      },
    };
  }
};

// Project KPIs summary; uses callable if available, else minimal stub
export const getProjectStats = async (companyId, projectId) => {
  try {
    const fn = httpsCallable(functions, "getProjectStats");
    const res = await fn({ companyId, projectId });
    return res?.data || {};
  } catch (e) {
    console.warn(
      "getProjectStats callable missing; returning stub",
      e?.message || e
    );
    return {
      finance: {
        receivablesDueWeek: 0,
        receivablesDueMonth: 0,
        collectedThisMonth: 0,
      },
      construction: {
        overallProgressPct: 0,
        openBlockers: 0,
        progressByBuilding: {},
      },
    };
  }
};

// Single-company mode: set a fixed companyId for all data partitioning
export const DEFAULT_COMPANY_ID = "O7zUWEz8Z3d4PPs2hslH";

export const ensureUserDefaultCompany = async (
  uid,
  { ownerName = null, ownerEmail = null } = {}
) => {
  // Try memberships first
  const memberships = await listUserMemberships(uid);
  if (memberships?.length) {
    return memberships[0].companyId;
  }
  // Create a personal company and owner membership
  const companyId = await createCompany(
    {
      name: ownerName ? `${ownerName}'s Org` : "My Organization",
      ownerName,
      ownerEmail,
    },
    uid
  );
  return companyId;
};

export const cancelBookingCallable = async (
  companyId,
  bookingId,
  projectId,
  plotId
) => {
  const fn = httpsCallable(functions, "cancelBooking");
  const res = await fn({ companyId, bookingId, projectId, plotId });
  return res.data;
};

function _randomToken() {
  return (
    Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
  );
}

export const addProject = async (companyId, projectData, userId) => {
  try {
    if (typeof companyId !== "string" || !companyId.trim()) {
      throw new Error("invalid_companyId");
    }
    const projectRef = await addDoc(
      collection(db, COMPANIES_COLLECTION, companyId, PROJECTS_COLLECTION),
      {
        ...projectData,
        createdBy: userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
    return projectRef.id;
  } catch (error) {
    console.error("Error adding project: ", error);
    throw error;
  }
};

export const getProjects = async (companyId, userId) => {
  try {
    const projectsQuery = query(
      collection(db, COMPANIES_COLLECTION, companyId, PROJECTS_COLLECTION),
      where("createdBy", "==", userId)
    );
    const querySnapshot = await getDocs(projectsQuery);
    const items = querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || null,
      updatedAt: doc.data().updatedAt?.toDate() || null,
    }));
    items.sort((a, b) => {
      const ta = a.createdAt ? a.createdAt.getTime() : -Infinity;
      const tb = b.createdAt ? b.createdAt.getTime() : -Infinity;
      return tb - ta;
    });
    return items;
  } catch (error) {
    console.error("Error getting projects: ", error);
    throw error;
  }
};

export const getProjectById = async (companyId, projectId) => {
  try {
    const projectDoc = await getDoc(
      doc(db, COMPANIES_COLLECTION, companyId, PROJECTS_COLLECTION, projectId)
    );
    if (!projectDoc.exists()) {
      throw new Error("Project not found");
    }
    return {
      id: projectDoc.id,
      ...projectDoc.data(),
      createdAt: projectDoc.data().createdAt?.toDate() || null,
      updatedAt: projectDoc.data().updatedAt?.toDate() || null,
    };
  } catch (error) {
    console.error("Error getting project: ", error);
    throw error;
  }
};

export const getProjectIdByName = async (companyId, name) => {
  const qCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION
  );
  const qSnap = await getDocs(query(qCol, where("name", "==", name)));
  if (qSnap.empty) return null;
  // Return the first match if multiple
  return qSnap.docs[0].id;
};

export const resolveProjectId = async (companyId, idOrName) => {
  if (!idOrName) return null;
  // Try direct doc lookup first
  try {
    const docRef = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      idOrName
    );
    const d = await getDoc(docRef);
    if (d.exists()) return idOrName;
  } catch (_) {}
  // Fallback to name lookup
  const byName = await getProjectIdByName(companyId, idOrName);
  return byName;
};

export const updateProject = async (companyId, projectId, updatedData) => {
  try {
    const projectRef = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId
    );
    await updateDoc(projectRef, {
      ...updatedData,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error updating project: ", error);
    throw error;
  }
};

export const deleteProject = async (companyId, projectId) => {
  try {
    await deleteDoc(
      doc(db, COMPANIES_COLLECTION, companyId, PROJECTS_COLLECTION, projectId)
    );
  } catch (error) {
    console.error("Error deleting project: ", error);
    throw error;
  }
};

/**
 * Check if user is the owner of a project
 * @param {string} projectId - ID of the project
 * @param {string} userId - ID of the user to check
 * @returns {Promise<boolean>} True if user is the owner
 */
export const isProjectOwner = async (companyId, projectId, userId) => {
  try {
    const project = await getProjectById(companyId, projectId);
    return project.createdBy === userId;
  } catch (error) {
    console.error("Error checking project ownership: ", error);
    return false;
  }
};

// Inventory: Phases
export const addPhase = async (companyId, projectId, data) => {
  try {
    const refCol = collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "phases"
    );
    const docRef = await addDoc(refCol, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding phase: ", error);
    throw error;
  }
};

export const listPhases = async (companyId, projectId) => {
  try {
    const snap = await getDocs(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        PROJECTS_COLLECTION,
        projectId,
        "phases"
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("Error listing phases: ", error);
    throw error;
  }
};

export const listUserMemberships = async (uid) => {
  try {
    const q = query(
      collectionGroup(db, "members"),
      where("uid", "==", uid),
      where("status", "==", "active")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const path = d.ref.path.split("/");
      const companyIndex = path.indexOf(COMPANIES_COLLECTION) + 1;
      const companyId = path[companyIndex];
      return { id: d.id, companyId, ...d.data() };
    });
  } catch (error) {
    console.error("Error listing memberships: ", error);
    if (error?.code === "permission-denied") return [];
    throw error;
  }
};

export const createInvite = async (companyId, { email, role }) => {
  try {
    const refCol = collection(db, COMPANIES_COLLECTION, companyId, "invites");
    const token = _randomToken();
    const docRef = await addDoc(refCol, {
      email: email,
      role: role,
      token: token,
      status: "pending",
      invitedBy: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { inviteId: docRef.id, token };
  } catch (error) {
    console.error("Error creating invite: ", error);
    throw error;
  }
};

// Leads
export const addLead = async (companyId, data) => {
  try {
    const ref = await addDoc(
      collection(db, COMPANIES_COLLECTION, companyId, LEADS_COLLECTION),
      {
        name: data?.name || null,
        phone: data?.phone || null,
        email: data?.email || null,
        source: data?.source || null,
        notes: data?.notes || null,
        assignedTo: data?.assignedTo || null,
        interestedProjectId: data?.interestedProjectId || null,
        interestedPlotId: data?.interestedPlotId || null,
        stage: data?.stage || "New",
        createdBy: data?.createdBy || null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
    );
    return ref.id;
  } catch (error) {
    console.error("Error adding lead: ", error);
    throw error;
  }
};

export const getLeadById = async (companyId, leadId) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    LEADS_COLLECTION,
    leadId
  );
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
};

export const updateLead = async (companyId, leadId, data) => {
  try {
    const ref = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      LEADS_COLLECTION,
      leadId
    );
    await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error("Error updating lead: ", error);
    throw error;
  }
};

export const listLeadsByStage = async (companyId, stage) => {
  const q = query(
    collection(db, COMPANIES_COLLECTION, companyId, LEADS_COLLECTION),
    where("stage", "==", stage)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const listLeadsByAssignee = async (companyId, uid) => {
  const q = query(
    collection(db, COMPANIES_COLLECTION, companyId, LEADS_COLLECTION),
    where("assignedTo", "==", uid)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const assignLead = async (companyId, leadId, assignedTo) => {
  try {
    const ref = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      LEADS_COLLECTION,
      leadId
    );
    await updateDoc(ref, {
      assignedTo: assignedTo || null,
      updatedAt: serverTimestamp(),
    });
    // log activity
    await addDoc(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        LEADS_COLLECTION,
        leadId,
        LEAD_ACTIVITY_COLLECTION
      ),
      {
        type: "assign",
        assignedTo: assignedTo || null,
        at: serverTimestamp(),
      }
    );
  } catch (error) {
    console.error("Error assigning lead: ", error);
    throw error;
  }
};

export const changeLeadStage = async (
  companyId,
  leadId,
  nextStage,
  meta = {}
) => {
  try {
    const ref = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      LEADS_COLLECTION,
      leadId
    );
    await updateDoc(ref, { stage: nextStage, updatedAt: serverTimestamp() });
    // log activity
    await addDoc(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        LEADS_COLLECTION,
        leadId,
        LEAD_ACTIVITY_COLLECTION
      ),
      {
        type: "stage_change",
        to: nextStage,
        meta: meta || null,
        at: serverTimestamp(),
      }
    );
  } catch (error) {
    console.error("Error changing lead stage: ", error);
    throw error;
  }
};

export const addLeadNote = async (companyId, leadId, payload) => {
  try {
    // free-form note + mentions, stored in activity stream
    await addDoc(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        LEADS_COLLECTION,
        leadId,
        LEAD_ACTIVITY_COLLECTION
      ),
      {
        type: "note",
        text: payload?.text || null,
        mentions: payload?.mentions || [],
        createdBy: payload?.createdBy || null,
        at: serverTimestamp(),
      }
    );
  } catch (error) {
    console.error("Error adding lead note: ", error);
    throw error;
  }
};

// Inventory: Blocks
export const addBlock = async (companyId, projectId, data) => {
  try {
    const refCol = collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "blocks"
    );
    const docRef = await addDoc(refCol, {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding block: ", error);
    throw error;
  }
};

export const listBlocks = async (companyId, projectId) => {
  try {
    const snap = await getDocs(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        PROJECTS_COLLECTION,
        projectId,
        "blocks"
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("Error listing blocks: ", error);
    throw error;
  }
};

// Inventory: Plots
export const addPlot = async (companyId, projectId, data) => {
  try {
    const refCol = collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "plots"
    );
    const docRef = await addDoc(refCol, {
      status: "Available",
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding plot: ", error);
    throw error;
  }
};

export const listPlots = async (companyId, projectId) => {
  try {
    const snap = await getDocs(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        PROJECTS_COLLECTION,
        projectId,
        "plots"
      )
    );
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.() || null,
      updatedAt: d.data().updatedAt?.toDate?.() || null,
      holdExpiresAt: d.data().holdExpiresAt?.toDate?.() || null,
    }));
    items.sort((a, b) =>
      (a.number || "")
        .toString()
        .localeCompare((b.number || "").toString(), undefined, {
          numeric: true,
        })
    );
    return items;
  } catch (error) {
    console.error("Error listing plots: ", error);
    throw error;
  }
};

export const updatePlotStatus = async (
  companyId,
  projectId,
  plotId,
  status
) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "plots",
      plotId
    );
    await updateDoc(refDoc, { status, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error("Error updating plot status: ", error);
    throw error;
  }
};

export const updatePlot = async (companyId, projectId, plotId, data) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "plots",
      plotId
    );
    await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error("Error updating plot: ", error);
    throw error;
  }
};

export const savePlotGeometry = async (
  companyId,
  projectId,
  plotId,
  points
) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "plots",
      plotId
    );
    await updateDoc(refDoc, {
      geometry: points || [],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error saving plot geometry: ", error);
    throw error;
  }
};

// Create a Hold with expiry (defaults to 4 hours)
export const createHold = async (companyId, projectId, plotId, user) => {
  const plotRef = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "plots",
    plotId
  );
  const bookingCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION
  );
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + HOLD_DURATION_HOURS_DEFAULT * 3600 * 1000)
  );

  return await runTransaction(db, async (tx) => {
    const plotSnap = await tx.get(plotRef);
    if (!plotSnap.exists()) throw new Error("Plot not found");
    const plot = plotSnap.data();
    const status = plot.status || "Available";

    if (status === "Booked" || status === "Sold")
      throw new Error("Plot already booked/sold");
    if (
      status === "Hold" &&
      plot.holdExpiresAt &&
      plot.holdExpiresAt.toMillis &&
      plot.holdExpiresAt.toMillis() > Date.now()
    )
      throw new Error("Plot already on hold");

    const bookingRef = doc(bookingCol);
    tx.set(bookingRef, {
      projectId,
      plotId,
      status: "pending",
      type: "hold",
      buyer: null,
      amount: null,
      paymentPlanId: null,
      createdBy: user?.uid || null,
      createdByName: user?.displayName || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      holdExpiresAt: expiresAt,
    });

    tx.update(plotRef, {
      status: "Hold",
      holdBy: user?.uid || null,
      holdByName: user?.displayName || null,
      holdBookingId: bookingRef.id,
      holdExpiresAt: expiresAt,
      updatedAt: serverTimestamp(),
    });

    return bookingRef.id;
  });
};

// Book a plot atomically; respects existing holds and prevents double booking
export const createBooking = async (
  companyId,
  projectId,
  plotId,
  payload,
  user
) => {
  const plotRef = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "plots",
    plotId
  );
  const bookingCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION
  );

  return await runTransaction(db, async (tx) => {
    const plotSnap = await tx.get(plotRef);
    if (!plotSnap.exists()) throw new Error("Plot not found");
    const plot = plotSnap.data();
    const status = plot.status || "Available";

    if (status === "Booked" || status === "Sold")
      throw new Error("Plot already booked/sold");
    if (
      status === "Hold" &&
      plot.holdExpiresAt &&
      plot.holdExpiresAt.toMillis &&
      plot.holdExpiresAt.toMillis() < Date.now()
    ) {
      // expired hold → treat as available
    } else if (
      status === "Hold" &&
      plot.holdBy &&
      user?.uid &&
      plot.holdBy !== user.uid
    ) {
      throw new Error("Plot is held by another user");
    }

    const bookingRef = doc(bookingCol);
    tx.set(bookingRef, {
      projectId,
      plotId,
      status: "pending",
      type: "booking",
      buyer: payload?.buyer || null,
      amount: payload?.amount || null,
      paymentPlanId: payload?.paymentPlanId || null,
      createdBy: user?.uid || null,
      createdByName: user?.displayName || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      fromHoldId: plot.holdBookingId || null,
    });

    tx.update(plotRef, {
      status: "Booked",
      bookingId: bookingRef.id,
      updatedAt: serverTimestamp(),
      holdBy: null,
      holdByName: null,
      holdBookingId: null,
      holdExpiresAt: null,
    });

    return bookingRef.id;
  });
};

export const updateBooking = async (companyId, bookingId, data) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      BOOKINGS_COLLECTION,
      bookingId
    );
    await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error("Error updating booking: ", error);
    throw error;
  }
};

export const getBookingById = async (companyId, bookingId) => {
  const refDoc = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION,
    bookingId
  );
  const snap = await getDoc(refDoc);
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
};

export const confirmBooking = async (companyId, bookingId) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      BOOKINGS_COLLECTION,
      bookingId
    );
    await updateDoc(refDoc, {
      status: "confirmed",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error("Error confirming booking: ", error);
    throw error;
  }
};

export const cancelBooking = async (
  companyId,
  bookingId,
  projectId,
  plotId
) => {
  try {
    const bookingRef = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      BOOKINGS_COLLECTION,
      bookingId
    );
    const plotRef = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "plots",
      plotId
    );

    await runTransaction(db, async (tx) => {
      const bookSnap = await tx.get(bookingRef);
      if (!bookSnap.exists()) return;
      const booking = bookSnap.data();
      if (booking.status === "cancelled") return;

      tx.update(bookingRef, {
        status: "cancelled",
        updatedAt: serverTimestamp(),
      });

      const plotSnap = await tx.get(plotRef);
      if (plotSnap.exists()) {
        const plot = plotSnap.data();
        if (plot.bookingId === bookingId) {
          tx.update(plotRef, {
            status: "Available",
            bookingId: null,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    console.error("Error cancelling booking: ", error);
    throw error;
  }
};

// Buildings
export const addBuilding = async (companyId, projectId, data) => {
  try {
    const refCol = collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "buildings"
    );
    const docRef = await addDoc(refCol, {
      name: data.name || "Building",
      floors: data.floors ? Number(data.floors) : null,
      code: data.code || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding building: ", error);
    throw error;
  }
};

export const listBuildings = async (companyId, projectId) => {
  try {
    const snap = await getDocs(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        PROJECTS_COLLECTION,
        projectId,
        "buildings"
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("Error listing buildings: ", error);
    throw error;
  }
};

// Wings (under a building)
export const addWing = async (companyId, projectId, buildingId, data) => {
  try {
    const refCol = collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "buildings",
      buildingId,
      "wings"
    );
    const docRef = await addDoc(refCol, {
      name: data.name || "Wing",
      code: data.code || null,
      floors: data.floors ? Number(data.floors) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding wing: ", error);
    throw error;
  }
};

export const listWings = async (companyId, projectId, buildingId) => {
  try {
    const snap = await getDocs(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        PROJECTS_COLLECTION,
        projectId,
        "buildings",
        buildingId,
        "wings"
      )
    );
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    console.error("Error listing wings: ", error);
    throw error;
  }
};

// Flats (under a building)
export const addFlat = async (companyId, projectId, buildingId, data) => {
  try {
    const refCol = collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "buildings",
      buildingId,
      "flats"
    );
    const docRef = await addDoc(refCol, {
      number: data.number || "",
      wing: data.wing || null,
      floor: data.floor ? Number(data.floor) : null,
      bhk: data.bhk || null,
      areaSqft: data.areaSqft ? Number(data.areaSqft) : null,
      priceBase: data.priceBase ? Number(data.priceBase) : null,
      status: data.status || "Available",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding flat: ", error);
    throw error;
  }
};

export const listFlats = async (companyId, projectId, buildingId) => {
  try {
    const snap = await getDocs(
      collection(
        db,
        COMPANIES_COLLECTION,
        companyId,
        PROJECTS_COLLECTION,
        projectId,
        "buildings",
        buildingId,
        "flats"
      )
    );
    const items = snap.docs.map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: d.data().createdAt?.toDate?.() || null,
      updatedAt: d.data().updatedAt?.toDate?.() || null,
      holdExpiresAt: d.data().holdExpiresAt?.toDate?.() || null,
    }));
    items.sort((a, b) =>
      (a.number || "")
        .toString()
        .localeCompare((b.number || "").toString(), undefined, {
          numeric: true,
        })
    );
    return items;
  } catch (error) {
    console.error("Error listing flats: ", error);
    throw error;
  }
};

export const updateFlatStatus = async (
  companyId,
  projectId,
  buildingId,
  flatId,
  status
) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "buildings",
      buildingId,
      "flats",
      flatId
    );
    await updateDoc(refDoc, { status, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error("Error updating flat status: ", error);
    throw error;
  }
};

export const updateFlat = async (
  companyId,
  projectId,
  buildingId,
  flatId,
  data
) => {
  try {
    const refDoc = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "buildings",
      buildingId,
      "flats",
      flatId
    );
    await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
  } catch (error) {
    console.error("Error updating flat: ", error);
    throw error;
  }
};

export const createFlatHold = async (
  companyId,
  projectId,
  buildingId,
  flatId,
  user
) => {
  const flatRef = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "buildings",
    buildingId,
    "flats",
    flatId
  );
  const bookingCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION
  );
  const expiresAt = Timestamp.fromDate(
    new Date(Date.now() + HOLD_DURATION_HOURS_DEFAULT * 3600 * 1000)
  );

  return await runTransaction(db, async (tx) => {
    const flatSnap = await tx.get(flatRef);
    if (!flatSnap.exists()) throw new Error("Flat not found");
    const flat = flatSnap.data();
    const status = flat.status || "Available";

    if (status === "Booked" || status === "Sold")
      throw new Error("Flat already booked/sold");
    if (
      status === "Hold" &&
      flat.holdExpiresAt &&
      flat.holdExpiresAt.toMillis &&
      flat.holdExpiresAt.toMillis() > Date.now()
    )
      throw new Error("Flat already on hold");

    const bookingRef = doc(bookingCol);
    tx.set(bookingRef, {
      projectId,
      buildingId,
      flatId,
      status: "pending",
      type: "hold",
      buyer: null,
      amount: null,
      paymentPlanId: null,
      createdBy: user?.uid || null,
      createdByName: user?.displayName || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      holdExpiresAt: expiresAt,
    });

    tx.update(flatRef, {
      status: "Hold",
      holdBy: user?.uid || null,
      holdByName: user?.displayName || null,
      holdBookingId: bookingRef.id,
      holdExpiresAt: expiresAt,
      updatedAt: serverTimestamp(),
    });

    return bookingRef.id;
  });
};

export const createFlatBooking = async (
  companyId,
  projectId,
  buildingId,
  flatId,
  payload,
  user
) => {
  const flatRef = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "buildings",
    buildingId,
    "flats",
    flatId
  );
  const bookingCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION
  );

  return await runTransaction(db, async (tx) => {
    const flatSnap = await tx.get(flatRef);
    if (!flatSnap.exists()) throw new Error("Flat not found");
    const flat = flatSnap.data();
    const status = flat.status || "Available";

    if (status === "Booked" || status === "Sold")
      throw new Error("Flat already booked/sold");
    if (
      status === "Hold" &&
      flat.holdExpiresAt &&
      flat.holdExpiresAt.toMillis &&
      flat.holdExpiresAt.toMillis() < Date.now()
    ) {
      // expired hold → treat as available
    } else if (
      status === "Hold" &&
      flat.holdBy &&
      user?.uid &&
      flat.holdBy !== user.uid
    ) {
      throw new Error("Flat is held by another user");
    }

    const bookingRef = doc(bookingCol);
    tx.set(bookingRef, {
      projectId,
      buildingId,
      flatId,
      status: "pending",
      type: "booking",
      buyer: payload?.buyer || null,
      amount: payload?.amount || null,
      paymentPlanId: payload?.paymentPlanId || null,
      createdBy: user?.uid || null,
      createdByName: user?.displayName || null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      fromHoldId: flat.holdBookingId || null,
    });

    tx.update(flatRef, {
      status: "Booked",
      bookingId: bookingRef.id,
      updatedAt: serverTimestamp(),
      holdBy: null,
      holdByName: null,
      holdBookingId: null,
      holdExpiresAt: null,
    });

    return bookingRef.id;
  });
};

export const cancelFlatBooking = async (
  companyId,
  bookingId,
  projectId,
  buildingId,
  flatId
) => {
  try {
    const bookingRef = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      BOOKINGS_COLLECTION,
      bookingId
    );
    const flatRef = doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "buildings",
      buildingId,
      "flats",
      flatId
    );

    await runTransaction(db, async (tx) => {
      const bookSnap = await tx.get(bookingRef);
      if (!bookSnap.exists()) return;
      const booking = bookSnap.data();
      if (booking.status === "cancelled") return;

      tx.update(bookingRef, {
        status: "cancelled",
        updatedAt: serverTimestamp(),
      });

      const flatSnap = await tx.get(flatRef);
      if (flatSnap.exists()) {
        const flat = flatSnap.data();
        if (flat.bookingId === bookingId) {
          tx.update(flatRef, {
            status: "Available",
            bookingId: null,
            updatedAt: serverTimestamp(),
          });
        }
      }
    });
  } catch (error) {
    console.error("Error cancelling flat booking: ", error);
    throw error;
  }
};

export const createCompany = async (data, ownerUid) => {
  try {
    const ref = await addDoc(collection(db, COMPANIES_COLLECTION), {
      name: data?.name || "Company",
      code: data?.code || null,
      createdBy: ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      status: data?.status || "active",
    });
    await setDoc(
      doc(db, COMPANIES_COLLECTION, ref.id, "members", ownerUid),
      {
        uid: ownerUid,
        role: "owner",
        email: data?.ownerEmail || null,
        displayName: data?.ownerName || null,
        status: "active",
        invitedBy: ownerUid,
        invitedAt: serverTimestamp(),
        acceptedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return ref.id;
  } catch (error) {
    console.error("Error creating company: ", error);
    throw error;
  }
};

export const addMemberToCompany = async (
  companyId,
  uid,
  { role = "viewer", email = null, displayName = null, status = "pending" }
) => {
  try {
    const ref = doc(db, COMPANIES_COLLECTION, companyId, "members", uid);
    await setDoc(
      ref,
      {
        uid,
        role,
        email,
        displayName,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    console.error("Error adding member: ", error);
    throw error;
  }
};

// Construction: Templates
export const addConstructionTemplate = async (companyId, projectId, data) => {
  const colRef = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "constructionTemplates"
  );
  const docRef = await addDoc(colRef, {
    name: data?.name || "Template",
    phases: data?.phases || [], // [{name, tasks:[{name, checklist:[...]}]}]
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const listConstructionTemplates = async (companyId, projectId) => {
  const snap = await getDocs(
    collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "constructionTemplates"
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Construction: Tasks
export const createTask = async (companyId, projectId, data) => {
  const colRef = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "tasks"
  );
  const docRef = await addDoc(colRef, {
    title: data?.title || "Task",
    phase: data?.phase || null,
    buildingId: data?.buildingId || null,
    checklist: data?.checklist || [], // [{label, checked:false}]
    assigneeUid: data?.assigneeUid || null,
    status: data?.status || "not_started",
    progressPct: data?.progressPct || 0,
    attachments: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateTask = async (companyId, projectId, taskId, data) => {
  const refDoc = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "tasks",
    taskId
  );
  await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
};

export const listTasks = async (
  companyId,
  projectId,
  { buildingId = null, phase = null } = {}
) => {
  let q = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "tasks"
  );
  let constraints = [];
  if (buildingId) constraints.push(where("buildingId", "==", buildingId));
  if (phase) constraints.push(where("phase", "==", phase));
  const snap = await getDocs(constraints.length ? query(q, ...constraints) : q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Construction: Task Updates and media uploads
export const uploadTaskPhoto = async (companyId, projectId, taskId, file) => {
  const path = `companies/${companyId}/projects/${projectId}/tasks/${taskId}/media/${Date.now()}-${
    file.name
  }`;
  const r = storageRef(storage, path);
  await uploadBytes(r, file);
  const url = await getDownloadURL(r);
  return { path, url };
};

export const addTaskUpdate = async (companyId, projectId, taskId, data) => {
  const colRef = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "tasks",
    taskId,
    "taskUpdates"
  );
  const docRef = await addDoc(colRef, {
    note: data?.note || null,
    photos: data?.photos || [], // [{url, path}]
    status: data?.status || null,
    progressPct:
      typeof data?.progressPct === "number" ? data.progressPct : null,
    assigneeUid: data?.assigneeUid || null,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
};

// Accounting: Budgets
export const addBudget = async (companyId, projectId, data) => {
  const colRef = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    BUDGETS_COLLECTION
  );
  const docRef = await addDoc(colRef, {
    category: data?.category || "uncategorized",
    amount: Number(data?.amount || 0),
    period: data?.period || null, // e.g. "2025-10" or null (overall)
    notes: data?.notes || null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const listBudgets = async (companyId, projectId) => {
  const snap = await getDocs(
    collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      BUDGETS_COLLECTION
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const updateBudget = async (companyId, projectId, budgetId, data) => {
  const refDoc = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    BUDGETS_COLLECTION,
    budgetId
  );
  await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
};

export const deleteBudget = async (companyId, projectId, budgetId) => {
  await deleteDoc(
    doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      BUDGETS_COLLECTION,
      budgetId
    )
  );
};

// Accounting: Expenses and invoice upload
export const uploadExpenseInvoice = async (companyId, projectId, file) => {
  const path = `companies/${companyId}/projects/${projectId}/expenses/invoices/${Date.now()}-${
    file.name
  }`;
  const r = storageRef(storage, path);
  await uploadBytes(r, file);
  const url = await getDownloadURL(r);
  return { path, url };
};

export const addExpense = async (companyId, projectId, data) => {
  const colRef = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    EXPENSES_COLLECTION
  );
  const docRef = await addDoc(colRef, {
    vendor: data?.vendor || null,
    amount: Number(data?.amount || 0),
    category: data?.category || "uncategorized",
    invoice: data?.invoice || null, // {url, path}
    buildingId: data?.buildingId || null,
    notes: data?.notes || null,
    txnDate: data?.txnDate || null, // Timestamp
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateExpense = async (companyId, projectId, expenseId, data) => {
  const refDoc = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    EXPENSES_COLLECTION,
    expenseId
  );
  await updateDoc(refDoc, { ...data, updatedAt: serverTimestamp() });
};

export const deleteExpense = async (companyId, projectId, expenseId) => {
  await deleteDoc(
    doc(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      EXPENSES_COLLECTION,
      expenseId
    )
  );
};

export const listExpenses = async (
  companyId,
  projectId,
  { category = null, buildingId = null } = {}
) => {
  const base = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    EXPENSES_COLLECTION
  );
  const filters = [];
  if (category) filters.push(where("category", "==", category));
  if (buildingId) filters.push(where("buildingId", "==", buildingId));
  const snap = await getDocs(filters.length ? query(base, ...filters) : base);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getProjectFinancials = async (companyId, projectId) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "projectFinancials",
    "summary"
  );
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

// Payment Plans under a project
export const addPaymentPlan = async (companyId, projectId, data) => {
  const refCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "paymentPlans"
  );
  const docRef = await addDoc(refCol, {
    name: data?.name || "Plan",
    type: data?.type || "milestone", // milestone|fixed
    milestones: data?.milestones || [], // [{label, percentage|amount, dueOffsetDays}]
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const listPaymentPlans = async (companyId, projectId) => {
  const snap = await getDocs(
    collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "paymentPlans"
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Invoices under a booking
export const createInvoice = async (companyId, bookingId, data) => {
  const refCol = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION,
    bookingId,
    "invoices"
  );
  const docRef = await addDoc(refCol, {
    title: data?.title || "Invoice",
    amountDue: Number(data?.amountDue || 0), // in paise for INR
    currency: data?.currency || "INR",
    dueDate: data?.dueDate || null, // Timestamp
    status: data?.status || "unpaid", // unpaid|partial|paid|void
    planMilestoneKey: data?.planMilestoneKey || null,
    razorpayOrderId: null,
    paidAmount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
};

export const updateInvoice = async (companyId, bookingId, invoiceId, data) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    BOOKINGS_COLLECTION,
    bookingId,
    "invoices",
    invoiceId
  );
  await updateDoc(ref, { ...data, updatedAt: serverTimestamp() });
};

export const listInvoices = async (companyId, bookingId) => {
  const snap = await getDocs(
    collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      BOOKINGS_COLLECTION,
      bookingId,
      "invoices"
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const listReceipts = async (companyId, bookingId, invoiceId) => {
  const snap = await getDocs(
    collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      BOOKINGS_COLLECTION,
      bookingId,
      "invoices",
      invoiceId,
      "receipts"
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// Callable wrappers for payments
export const createCheckoutCallable = async (
  companyId,
  bookingId,
  invoiceId,
  amount,
  currency = "INR",
  idempotencyKey = null
) => {
  const fn = httpsCallable(functions, "createCheckout");
  const res = await fn({
    companyId,
    bookingId,
    invoiceId,
    amount,
    currency,
    idempotencyKey,
  });
  return res.data; // { ok, orderId, keyId }
};

export const reconcilePaymentCallable = async (
  companyId,
  bookingId,
  invoiceId,
  { orderId = null, paymentId = null, amount = null, status = null } = {}
) => {
  const fn = httpsCallable(functions, "reconcilePayment");
  const res = await fn({
    companyId,
    bookingId,
    invoiceId,
    orderId,
    paymentId,
    amount,
    status,
  });
  return res.data;
};

export const generateReceiptPdfCallable = async (
  companyId,
  bookingId,
  invoiceId,
  receiptId
) => {
  const fn = httpsCallable(functions, "generateReceiptPdf");
  const res = await fn({ companyId, bookingId, invoiceId, receiptId });
  return res.data; // { ok, url }
};

// --- Document Management Services ---
export const versionNextCallable = async (companyId, projectId, docId) => {
  const fn = httpsCallable(functions, "versionNext");
  const res = await fn({ companyId, projectId, docId });
  return res.data; // { ok, version }
};

export const createSignedDownloadUrlCallable = async (
  companyId,
  path,
  expiresSec = 3600
) => {
  const fn = httpsCallable(functions, "createSignedDownloadUrl");
  const res = await fn({ companyId, path, expiresSec });
  return res.data; // { ok, url }
};

export const ensureProjectDocumentMeta = async (
  companyId,
  projectId,
  docId,
  { docType }
) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "documents",
    docId
  );
  await setDoc(
    ref,
    {
      docType: docType || "general",
      entityRef: { type: "project", id: projectId },
      latestVersion: 0,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  return ref.id;
};

export const addProjectDocumentVersionMeta = async (
  companyId,
  projectId,
  docId,
  { version, path, size, contentType, uploadedBy }
) => {
  const metaRef = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "documents",
    docId
  );
  // create a versions subcollection document
  const vCol = collection(metaRef, "versions");
  await addDoc(vCol, {
    version: Number(version),
    path,
    size: Number(size || 0),
    contentType: contentType || null,
    uploadedBy: uploadedBy || null,
    uploadedAt: serverTimestamp(),
  });
  await updateDoc(metaRef, {
    latestVersion: Number(version),
    updatedAt: serverTimestamp(),
  });
};

export const uploadProjectDocument = async (
  companyId,
  projectId,
  { docType, docId, version, file, uploadedBy = null }
) => {
  const path = `companies/${companyId}/projects/${projectId}/documents/${docType}/${docId}/v${version}/${file.name}`;
  const r = storageRef(storage, path);
  const snap = await uploadBytes(r, file);
  await ensureProjectDocumentMeta(companyId, projectId, docId, { docType });
  await addProjectDocumentVersionMeta(companyId, projectId, docId, {
    version,
    path,
    size: snap.metadata.size,
    contentType: snap.metadata.contentType,
    uploadedBy,
  });
  return { path };
};

export const listProjectDocumentMetas = async (companyId, projectId) => {
  const c = collection(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "documents"
  );
  const snap = await getDocs(c);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

export const getProjectDocumentMeta = async (companyId, projectId, docId) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "documents",
    docId
  );
  const snap = await getDoc(ref);
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
};

export const listProjectDocumentVersions = async (
  companyId,
  projectId,
  docId
) => {
  const meta = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "documents",
    docId
  );
  const vCol = collection(meta, "versions");
  const snap = await getDocs(vCol);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => Number(b.version || 0) - Number(a.version || 0));
};

// --- Advanced Search ---
export const searchEntitiesCallable = async (companyId, payload) => {
  const fn = httpsCallable(functions, "searchEntities");
  const res = await fn({ companyId, ...payload });
  return res.data; // { ok, items, nextPageToken }
};

// Saved search views per user
export const saveSearchView = async (companyId, uid, viewId, data) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    "users",
    uid,
    "searchViews",
    viewId
  );
  await setDoc(
    ref,
    { ...data, updatedAt: serverTimestamp(), createdAt: serverTimestamp() },
    { merge: true }
  );
  return viewId;
};

export const listSearchViews = async (companyId, uid) => {
  const snap = await getDocs(
    collection(db, COMPANIES_COLLECTION, companyId, "users", uid, "searchViews")
  );
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort(
      (a, b) =>
        (b.updatedAt?.toMillis?.() || 0) - (a.updatedAt?.toMillis?.() || 0)
    );
};

export const deleteSearchView = async (companyId, uid, viewId) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    "users",
    uid,
    "searchViews",
    viewId
  );
  await deleteDoc(ref);
};

// Documents: metadata upsert and list
export const addProjectDocumentMeta = async (
  companyId,
  projectId,
  docId,
  payload
) => {
  const ref = doc(
    db,
    COMPANIES_COLLECTION,
    companyId,
    PROJECTS_COLLECTION,
    projectId,
    "documents",
    docId
  );
  await setDoc(
    ref,
    { ...payload, updatedAt: serverTimestamp() },
    { merge: true }
  );
  return ref.id;
};

export const listProjectDocuments = async (companyId, projectId) => {
  const snap = await getDocs(
    collection(
      db,
      COMPANIES_COLLECTION,
      companyId,
      PROJECTS_COLLECTION,
      projectId,
      "documents"
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};
