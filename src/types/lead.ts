import { Timestamp } from "firebase/firestore";

export type LeadStage =
  | "new"
  | "contacted"
  | "qualified"
  | "proposal"
  | "won"
  | "lost";

export const LEAD_STAGES: LeadStage[] = [
  "new",
  "contacted",
  "qualified",
  "proposal",
  "won",
  "lost",
];

export interface LeadActivityData {
  from?: string;
  to?: string;
  note?: string;
  oldValue?: any;
  newValue?: any;
  newStage?: string;
  assignedTo?: string | null;
  assignedToName?: string | null;
}

export interface LeadActivity {
  id: string;
  type:
    | "stage_change"
    | "assignment"
    | "note"
    | "status_change"
    | "created"
    | "updated"
    | "deleted";
  userId: string;
  userName: string;
  timestamp?: Timestamp | FieldValue;
  data: LeadActivityData;
}

export interface Lead {
  id: string;
  companyId: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  stage: LeadStage;
  notes: string;
  assignedTo: string | null;
  assignedToName?: string;
  interestedProjectId?: string;
  interestedProjectName?: string;
  interestedPlotId?: string;
  createdBy: string;
  createdByName: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastActivityAt: Timestamp;
  status: "active" | "archived";
  // For internal use
  _path?: string;
  [key: string]: any; // For any additional dynamic properties
}
