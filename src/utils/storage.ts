import { PersistedAppState, ProcedureCode, StudentEvaluation } from '../types/evaluation';

const STORAGE_KEY = 'lape_checklists_ur_2023_v1';

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createBlankStudent(examinerName = '', procedureCode: ProcedureCode = 'A'): StudentEvaluation {
  const today = new Date().toISOString().slice(0, 10);
  const nowIso = new Date().toISOString();
  return {
    id: createId('stu'),
    procedureCode,
    metadata: {
      studentName: '',
      registrationNumber: '',
      program: '',
      clinicalSettingType: 'Hospital Ward',
      clinicalSettingName: '',
      academicYear: '',
      levelOfStudy: '',
      placementFrom: '',
      placementTo: '',
      evaluationType: 'Formative',
      clinicalCaseNote: '',
      evaluationDate: today,
      durationMinutes: 30,
      strengths: '',
      areasForImprovement: '',
      examiner1Name: examinerName,
      examiner2Name: '',
      studentSignatureName: '',
    },
    scores: {},
    itemNotes: {},
    timer: {
      presetMinutes: 30,
      remainingSeconds: 30 * 60,
      isRunning: false,
      lastTickAt: null,
      tenMinAlertDismissed: false,
    },
    activated: false,
    activatedAt: null,
    appeals: [],
    auditTrail: [
      {
        id: createId('aud'),
        timestamp: nowIso,
        action: 'Evaluation Created',
        details: `Initialized student evaluation sheet (Procedure ${procedureCode}).`,
        actor: examinerName || 'Examiner',
      },
    ],
    updatedAt: nowIso,
  };
}

export function createDefaultState(): PersistedAppState {
  const firstStudent = createBlankStudent();
  return {
    version: 1,
    users: [],
    currentUserId: null,
    idleTimeoutMinutes: 5,
    isLocked: false,
    activeStudentId: firstStudent.id,
    activeStep: 1,
    showAllSections: false,
    scrollY: 0,
    students: [firstStudent],
    lastSavedAt: new Date().toISOString(),
  };
}

export function loadPersistedState(): PersistedAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.students) || parsed.students.length === 0) {
      return createDefaultState();
    }
    const users = Array.isArray(parsed.users) ? parsed.users : [];
    const validCurrentUserId =
      typeof parsed.currentUserId === 'string' && users.some((u) => u.id === parsed.currentUserId)
        ? parsed.currentUserId
        : null;
    const validActive = parsed.students.some((s) => s.id === parsed.activeStudentId)
      ? (parsed.activeStudentId as string)
      : parsed.students[0].id;
    return {
      version: 1,
      users,
      currentUserId: validCurrentUserId,
      idleTimeoutMinutes:
        typeof parsed.idleTimeoutMinutes === 'number' &&
        parsed.idleTimeoutMinutes >= 1 &&
        parsed.idleTimeoutMinutes <= 15
          ? parsed.idleTimeoutMinutes
          : 5,
      isLocked: validCurrentUserId ? Boolean(parsed.isLocked) : false,
      activeStudentId: validActive,
      activeStep:
        parsed.activeStep === 1 ||
        parsed.activeStep === 2 ||
        parsed.activeStep === 3 ||
        parsed.activeStep === 4 ||
        parsed.activeStep === 5
          ? parsed.activeStep
          : 1,
      showAllSections: Boolean(parsed.showAllSections),
      scrollY: typeof parsed.scrollY === 'number' ? parsed.scrollY : 0,
      students: parsed.students,
      lastSavedAt: typeof parsed.lastSavedAt === 'string' ? parsed.lastSavedAt : new Date().toISOString(),
    };
  } catch {
    return createDefaultState();
  }
}

export function savePersistedState(state: PersistedAppState): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}
