export type ClinicalSettingType = 'Health Center' | 'Hospital Ward';
export type EvaluationType = 'Formative' | 'Summative';
export type MidwiferyProgram = 'Advanced Diploma' | 'Bachelor' | '';
export type ProcedureCode = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L';
export type AppealStatus = 'Pending' | 'Upheld' | 'Adjusted' | 'Dismissed';
export type EvaluationStep = 1 | 2 | 3 | 4 | 5;

export interface ExaminerUser {
  id: string;
  username: string;
  telephone: string;
  licenseNumber?: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
}

export interface RubricItem {
  id: string;
  label: string;
  maxMarks: number;
  group?: string;
}

export interface RubricSection {
  roman: string;
  title: string;
  fullMarks: number;
  timeLabel?: string;
  items: RubricItem[];
}

export interface ProcedureDefinition {
  code: ProcedureCode;
  title: string;
  fullMarks: 40;
  timeLabel: string;
  items: RubricItem[];
}

export interface AppealRecord {
  id: string;
  submittedAt: string;
  reason: string;
  adjustment: number;
  status: AppealStatus;
  concerns: string[];
  concernNotes: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  details: string;
  actor: string;
}

export interface StudentMetadata {
  studentName: string;
  registrationNumber: string;
  program?: MidwiferyProgram;
  clinicalSettingType: ClinicalSettingType;
  clinicalSettingName: string;
  academicYear: string;
  levelOfStudy: string;
  placementFrom: string;
  placementTo: string;
  evaluationType: EvaluationType;
  clinicalCaseNote: string;
  evaluationDate: string;
  durationMinutes: number;
  strengths: string;
  areasForImprovement: string;
  examiner1Name: string;
  examiner2Name: string;
  studentSignatureName: string;
}

export interface StudentTimerState {
  presetMinutes: number;
  remainingSeconds: number;
  isRunning: boolean;
  lastTickAt: number | null;
  tenMinAlertDismissed: boolean;
}

export interface StudentEvaluation {
  id: string;
  procedureCode: ProcedureCode;
  metadata: StudentMetadata;
  scores: Record<string, number>;
  itemNotes: Record<string, string>;
  timer: StudentTimerState;
  activated: boolean;
  activatedAt: string | null;
  appeals: AppealRecord[];
  auditTrail: AuditEntry[];
  updatedAt: string;
}

export interface PersistedAppState {
  version: 1;
  users: ExaminerUser[];
  currentUserId: string | null;
  idleTimeoutMinutes: number;
  isLocked: boolean;
  activeStudentId: string;
  activeStep: EvaluationStep;
  showAllSections: boolean;
  scrollY: number;
  students: StudentEvaluation[];
  lastSavedAt: string;
}

export interface SharedStudentReport {
  toolVersion: '2023';
  exportedAt: string;
  examinerName: string;
  procedureCode: ProcedureCode;
  procedureTitle: string;
  metadata: StudentMetadata;
  scores: Record<string, number>;
  itemNotes: Record<string, string>;
  baseTotal: number;
  appealAdjustment: number;
  finalTotal: number;
  activated: boolean;
  activatedAt: string | null;
  appeals: AppealRecord[];
}
