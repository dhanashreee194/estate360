import { db, DEFAULT_COMPANY_ID } from "./firebase";
import {
  collection,
  doc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  DocumentReference,
  FieldValue,
  getDoc,
  QueryConstraint,
} from "firebase/firestore";
import { Lead, LeadActivity, LeadStage } from "../types/lead";

export const LEAD_STAGES: LeadStage[] = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "won",
  "lost",
];

const getLeadsCollection = (companyId: string = DEFAULT_COMPANY_ID) =>
  collection(db, "companies", companyId, "leads");

const getLeadDoc = (leadId: string, companyId: string = DEFAULT_COMPANY_ID) =>
  doc(db, "companies", companyId, "leads", leadId);

const getLeadActivitiesCollection = (
  leadId: string,
  companyId: string = DEFAULT_COMPANY_ID
) => collection(db, "companies", companyId, "leads", leadId, "leadActivity");

export const getLeads = async (
  filters: { stage?: LeadStage; assignedTo?: string } = {}
): Promise<Lead[]> => {
  const companyId = DEFAULT_COMPANY_ID;
  const q = query(
    getLeadsCollection(companyId),
    ...(filters ? buildQueryConstraints(filters) : []),
    where("companyId", "==", companyId),
    orderBy("updatedAt", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => {
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      createdAt: data.createdAt?.toDate(),
      updatedAt: data.updatedAt?.toDate(),
      lastActivityAt: data.lastActivityAt?.toDate(),
    } as Lead;
  });
};

export const getLead = async (
  leadId: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<Lead | null> => {
  const docRef = getLeadDoc(leadId, companyId);
  const docSnap = await getDoc(docRef);

  if (!docSnap.exists()) {
    return null;
  }

  return {
    id: docSnap.id,
    ...docSnap.data(),
    createdAt: docSnap.data().createdAt?.toDate(),
    updatedAt: docSnap.data().updatedAt?.toDate(),
    lastActivityAt: docSnap.data().lastActivityAt?.toDate(),
    _path: docSnap.ref.path,
  } as Lead;
};

export const createLead = async (
  leadData: Omit<
    Lead,
    "id" | "createdAt" | "updatedAt" | "lastActivityAt" | "status"
  >,
  userId: string,
  userName: string
): Promise<DocumentReference> => {
  const now = serverTimestamp() as Timestamp;
  const newLead = {
    ...leadData,
    companyId: leadData.companyId || DEFAULT_COMPANY_ID,
    createdBy: userId,
    createdAt: now,
    updatedAt: now,
    lastActivityAt: now,
    status: "active" as const,
  };

  const docRef = await addDoc(getLeadsCollection(leadData.companyId), newLead);

  // Log the lead creation activity
  await logLeadActivity(docRef.id, {
    type: "created",
    userId,
    userName,
    timestamp: now,
    data: {
      newStage: leadData.stage,
      newValue: `Lead created with stage: ${leadData.stage}`,
    },
  });

  return docRef;
};

export const updateLeadStage = async (
  leadId: string,
  newStage: LeadStage,
  userId?: string,
  userName: string = "System"
): Promise<void> => {
  const companyId = DEFAULT_COMPANY_ID;
  const leadRef = getLeadDoc(leadId, companyId);
  const lead = await getLead(leadId, companyId);

  if (!lead) {
    throw new Error("Lead not found");
  }

  await updateDoc(leadRef, {
    stage: newStage,
    updatedAt: serverTimestamp(),
    lastActivityAt: serverTimestamp(),
  });

  await logLeadActivity(leadId, {
    type: "stage_change",
    userId: userId || "system",
    userName: userName || "System",
    timestamp: serverTimestamp(),
    data: {
      from: lead?.stage,
      to: newStage,
      newStage,
      newValue: `Stage changed from ${lead?.stage} to ${newStage}`,
    },
  });
};

export const assignLead = async (
  leadId: string,
  assignedTo: string | null,
  assignedToName: string | null = null,
  userId?: string,
  userName: string = "System"
): Promise<void> => {
  const companyId = DEFAULT_COMPANY_ID;
  const leadRef = getLeadDoc(leadId, companyId);
  const updates: Partial<Lead> = {
    assignedTo,
    updatedAt: serverTimestamp() as Timestamp,
    lastActivityAt: serverTimestamp() as Timestamp,
  };

  if (assignedToName) {
    updates.assignedToName = assignedToName;
  }

  await updateDoc(leadRef, updates);

  await logLeadActivity(leadId, {
    type: "assignment",
    userId: userId || "system",
    userName: userName || "System",
    timestamp: serverTimestamp(),
    data: {
      assignedTo,
      assignedToName: assignedToName || null,
      newValue: assignedTo
        ? `Assigned to ${assignedToName || "user"}`
        : "Unassigned",
    },
  });
};

export const addLeadNote = async (
  leadId: string,
  note: string,
  userId?: string,
  userName: string = "System"
): Promise<void> => {
  const companyId = DEFAULT_COMPANY_ID;
  const leadRef = getLeadDoc(leadId, companyId);

  await updateDoc(leadRef, {
    updatedAt: serverTimestamp(),
    lastActivityAt: serverTimestamp(),
  });

  await logLeadActivity(leadId, {
    type: "note",
    userId: userId || "system",
    userName: userName || "System",
    timestamp: serverTimestamp(),
    data: {
      note,
      newValue: `Note: ${note.substring(0, 50)}${
        note.length > 50 ? "..." : ""
      }`,
    },
  });
};

export const getLeadActivities = async (
  leadId: string,
  companyId: string = DEFAULT_COMPANY_ID
): Promise<LeadActivity[]> => {
  const q = query(
    getLeadActivitiesCollection(leadId, companyId),
    orderBy("timestamp", "desc")
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as LeadActivity[];
};

export const logLeadActivity = async (
  leadId: string,
  activity: Omit<LeadActivity, "id" | "timestamp"> & {
    timestamp?: Timestamp | FieldValue;
  }
): Promise<void> => {
  const activityRef = collection(
    db,
    "companies",
    DEFAULT_COMPANY_ID,
    "leads",
    leadId,
    "leadActivity"
  );
  await addDoc(activityRef, {
    ...activity,
    timestamp: activity.timestamp || serverTimestamp(),
  });
};

const buildQueryConstraints = (filters: {
  stage?: LeadStage;
  assignedTo?: string;
}): any[] => {
  const constraints: QueryConstraint[] = [];

  if (filters.stage) {
    constraints.push(where("stage", "==", filters.stage));
  }

  if (filters.assignedTo) {
    if (filters.assignedTo === "unassigned") {
      constraints.push(where("assignedTo", "==", null));
    } else {
      constraints.push(where("assignedTo", "==", filters.assignedTo));
    }
  }

  return constraints;
};
