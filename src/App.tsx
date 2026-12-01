import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  Layers,
  ListChecks,
  Lock,
  Mail,
  Moon,
  Plus,
  Printer,
  Settings,
  Share2,
  ShieldAlert,
  Sun,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AuthGate } from './components/AuthGate';
import { GmailPanel } from './components/GmailPanel';
import { RubricSectionCard } from './components/RubricSectionCard';
import { SettingsModal } from './components/SettingsModal';
import { BatchPrintSummary, SharedReportView } from './components/StudentReportView';
import { TimerBar } from './components/TimerBar';
import {
  clearCachedGoogleAccessToken,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
} from './services/googleAuth';
import {
  calculateEvaluationTotals,
  POST_PROCEDURE_SECTIONS,
  PREP_AND_CASE_SECTIONS,
  PROCEDURE_CODES,
  PROCEDURE_CONCERN_FLAGS,
  PROCEDURES_A_TO_L,
  sumProcedureMarks,
  sumSectionMarks,
} from './data/rubric2023';
import {
  AppealStatus,
  EvaluationStep,
  ExaminerUser,
  PersistedAppState,
  ProcedureCode,
  SharedStudentReport,
  StudentEvaluation,
} from './types/evaluation';
import { buildPlainTextSummary, buildShareLink, downloadStudentReportHtml, parseShareHash } from './utils/share';
import { createBlankStudent, createId, loadPersistedState, savePersistedState } from './utils/storage';

const STEP_LABELS: { step: EvaluationStep; short: string; marks?: string }[] = [
  { step: 1, short: '1. Student & Setting' },
  { step: 2, short: '2. Prep & Case (I–V)', marks: '35' },
  { step: 3, short: '3. Procedure (VI)', marks: '40' },
  { step: 4, short: '4. Attitude & Wrap-Up (VII–XII)', marks: '25' },
  { step: 5, short: '5. Finalize, Appeals & Share' },
];

export default function App() {
  const [sharedReport, setSharedReport] = useState<SharedStudentReport | null>(() =>
    parseShareHash(window.location.hash)
  );
  const [appState, setAppState] = useState<PersistedAppState>(() => loadPersistedState());
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
  const [showSettings, setShowSettings] = useState(false);
  const [showGmailModal, setShowGmailModal] = useState(false);
  const [printMode, setPrintMode] = useState<'none' | 'single' | 'batch'>('none');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string>('');

  // In-memory Google Workspace OAuth state for Gmail
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState(true);
  const [isGoogleLoggingIn, setIsGoogleLoggingIn] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState('');

  // Appeal / Reclamation form state (Step 5)
  const [appealReason, setAppealReason] = useState('');
  const [appealAdjustment, setAppealAdjustment] = useState('0');
  const [appealStatus, setAppealStatus] = useState<AppealStatus>('Adjusted');
  const [appealConcerns, setAppealConcerns] = useState<string[]>([]);
  const [appealConcernNotes, setAppealConcernNotes] = useState('');

  const lastActivityRef = useRef<number>(Date.now());
  const pendingRestoreScrollRef = useRef<number | null>(null);

  const currentUser = useMemo(
    () => appState.users.find((u) => u.id === appState.currentUserId) ?? null,
    [appState.users, appState.currentUserId]
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Listen for hash changes (#lape=...)
  useEffect(() => {
    function onHashChange() {
      setSharedReport(parseShareHash(window.location.hash));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Auto-save state to localStorage on every update
  useEffect(() => {
    savePersistedState(appState);
  }, [appState]);

  // Restore scroll position after unlocking
  useEffect(() => {
    if (!appState.isLocked && currentUser && pendingRestoreScrollRef.current !== null) {
      const targetY = pendingRestoreScrollRef.current;
      pendingRestoreScrollRef.current = null;
      requestAnimationFrame(() => {
        window.scrollTo({ top: targetY, behavior: 'auto' });
      });
    }
  }, [appState.isLocked, currentUser]);

  // Initialize Google Workspace auth state listener (token held in memory only)
  useEffect(() => {
    return initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
        setNeedsGoogleAuth(false);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
        setNeedsGoogleAuth(true);
      }
    );
  }, []);

  const handleGoogleLogin = useCallback(async () => {
    setIsGoogleLoggingIn(true);
    setGoogleAuthError('');
    try {
      const { user, accessToken } = await googleSignIn();
      setGoogleUser(user);
      setGoogleToken(accessToken);
      setNeedsGoogleAuth(false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to sign in with Google. Check your internet connection and pop-up permissions.';
      setGoogleAuthError(msg);
      setNeedsGoogleAuth(true);
    } finally {
      setIsGoogleLoggingIn(false);
    }
  }, []);

  const handleGoogleLogout = useCallback(async () => {
    await googleLogout();
    setGoogleUser(null);
    setGoogleToken(null);
    setNeedsGoogleAuth(true);
    setGoogleAuthError('');
  }, []);

  const handleGoogleAuthExpired = useCallback(() => {
    clearCachedGoogleAccessToken();
    setGoogleToken(null);
    setNeedsGoogleAuth(true);
  }, []);

  // Record activity & enforce Automatic Idle Lock
  const triggerLockNow = useCallback(() => {
    const currentY = window.scrollY;
    setShowSettings(false);
    setShowGmailModal(false);
    setAppState((prev) => {
      if (!prev.currentUserId || prev.isLocked) return prev;
      return {
        ...prev,
        isLocked: true,
        scrollY: currentY,
        lastSavedAt: new Date().toISOString(),
      };
    });
  }, []);

  useEffect(() => {
    if (!currentUser || appState.isLocked || sharedReport) {
      return;
    }

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'scroll'];
    for (const evt of events) {
      window.addEventListener(evt, markActive, { passive: true });
    }

    const interval = window.setInterval(() => {
      const elapsedMs = Date.now() - lastActivityRef.current;
      if (elapsedMs >= appState.idleTimeoutMinutes * 60 * 1000) {
        triggerLockNow();
      }
    }, 5000);

    return () => {
      for (const evt of events) {
        window.removeEventListener(evt, markActive);
      }
      window.clearInterval(interval);
    };
  }, [currentUser, appState.isLocked, appState.idleTimeoutMinutes, sharedReport, triggerLockNow]);

  // Live 1-second timer tick for any running student timer
  useEffect(() => {
    const hasRunning = appState.students.some((s) => s.timer.isRunning);
    if (!hasRunning || appState.isLocked || !currentUser || sharedReport) {
      return;
    }

    const id = window.setInterval(() => {
      setAppState((prev) => {
        let changed = false;
        const students = prev.students.map((stu) => {
          if (!stu.timer.isRunning) return stu;
          changed = true;
          const nextRemaining = Math.max(0, stu.timer.remainingSeconds - 1);
          return {
            ...stu,
            timer: {
              ...stu.timer,
              remainingSeconds: nextRemaining,
              isRunning: nextRemaining > 0,
              lastTickAt: Date.now(),
            },
          };
        });
        if (!changed) return prev;
        return { ...prev, students, lastSavedAt: new Date().toISOString() };
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [appState.students, appState.isLocked, currentUser, sharedReport]);

  const activeStudent = useMemo(() => {
    return appState.students.find((s) => s.id === appState.activeStudentId) ?? appState.students[0];
  }, [appState.students, appState.activeStudentId]);

  const activeTotals = useMemo(() => calculateEvaluationTotals(activeStudent), [activeStudent]);
  const activeProcedure = PROCEDURES_A_TO_L[activeStudent.procedureCode];
  const activeExaminerName = activeStudent.metadata.examiner1Name.trim() || currentUser?.username || 'Examiner';
  const batchExaminerNames = useMemo(
    () =>
      Array.from(
        new Set(
          appState.students
            .map((s) => s.metadata.examiner1Name.trim())
            .filter(Boolean)
        )
      ).join(', ') || currentUser?.username || '',
    [appState.students, currentUser]
  );

  function updateActiveStudent(updater: (student: StudentEvaluation) => StudentEvaluation) {
    setAppState((prev) => {
      const nowIso = new Date().toISOString();
      const students = prev.students.map((s) => {
        if (s.id !== activeStudent.id) return s;
        const updated = updater(s);
        return { ...updated, updatedAt: nowIso };
      });
      return { ...prev, students, lastSavedAt: nowIso };
    });
  }

  function flashBanner(message: string) {
    setFeedbackBanner(message);
    window.setTimeout(() => {
      setFeedbackBanner((cur) => (cur === message ? '' : cur));
    }, 3500);
  }

  // Read-only shared report view via #lape=...
  if (sharedReport) {
    return (
      <SharedReportView
        report={sharedReport}
        onExitReportMode={() => {
          window.history.replaceState(null, '', window.location.pathname);
          setSharedReport(null);
        }}
      />
    );
  }

  // Multi-User Examiner Authentication Gate (Register any examiner / Sign In / Forgot Password)
  if (!currentUser || appState.isLocked) {
    const activeName = activeStudent.metadata.studentName.trim() || 'Unnamed Student';
    return (
      <AuthGate
        users={appState.users}
        lockedUser={currentUser}
        activeStudentSummary={`${activeName} (${activeTotals.finalTotal}/100)`}
        studentCount={appState.students.length}
        onRegisterUser={(newUser: ExaminerUser) => {
          lastActivityRef.current = Date.now();
          setAppState((prev) => ({
            ...prev,
            users: [...prev.users, newUser],
            currentUserId: newUser.id,
            isLocked: false,
            students: prev.students.map((s, idx) =>
              idx === 0 && !s.metadata.examiner1Name
                ? { ...s, metadata: { ...s.metadata, examiner1Name: newUser.username } }
                : s
            ),
            lastSavedAt: new Date().toISOString(),
          }));
        }}
        onSignInUser={(userId: string) => {
          lastActivityRef.current = Date.now();
          pendingRestoreScrollRef.current = appState.scrollY;
          setAppState((prev) => {
            const signedIn = prev.users.find((u) => u.id === userId);
            return {
              ...prev,
              currentUserId: userId,
              isLocked: false,
              students:
                signedIn && prev.students.length === 1 && !prev.students[0].metadata.examiner1Name
                  ? [
                      {
                        ...prev.students[0],
                        metadata: { ...prev.students[0].metadata, examiner1Name: signedIn.username },
                      },
                    ]
                  : prev.students,
              lastSavedAt: new Date().toISOString(),
            };
          });
        }}
        onPasswordRecovered={(updatedUser: ExaminerUser) => {
          setAppState((prev) => ({
            ...prev,
            users: prev.users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
            lastSavedAt: new Date().toISOString(),
          }));
        }}
      />
    );
  }

  // Print / PDF Views (Single or Batch)
  if (printMode === 'single') {
    const reportPayload = {
      toolVersion: '2023' as const,
      exportedAt: new Date().toISOString(),
      examinerName: activeExaminerName,
      procedureCode: activeStudent.procedureCode,
      procedureTitle: activeProcedure.title,
      metadata: activeStudent.metadata,
      scores: activeStudent.scores,
      itemNotes: activeStudent.itemNotes,
      baseTotal: activeTotals.baseTotal,
      appealAdjustment: activeTotals.appealAdjustment,
      finalTotal: activeTotals.finalTotal,
      activated: activeStudent.activated,
      activatedAt: activeStudent.activatedAt,
      appeals: activeStudent.appeals,
    };
    return <SharedReportView report={reportPayload} onExitReportMode={() => setPrintMode('none')} />;
  }

  if (printMode === 'batch') {
    return (
      <BatchPrintSummary
        students={appState.students}
        examinerName={batchExaminerNames}
        onClose={() => setPrintMode('none')}
      />
    );
  }

  function handleAddStudent() {
    const nextStudent = createBlankStudent(currentUser?.username ?? '', activeStudent.procedureCode);
    setAppState((prev) => ({
      ...prev,
      students: [...prev.students, nextStudent],
      activeStudentId: nextStudent.id,
      activeStep: 1,
      lastSavedAt: new Date().toISOString(),
    }));
    flashBanner('New student evaluation tab added and auto-saved.');
  }

  function handleDeleteStudent(id: string) {
    if (appState.students.length <= 1) return;
    setAppState((prev) => {
      const remaining = prev.students.filter((s) => s.id !== id);
      const nextActive = prev.activeStudentId === id ? remaining[0].id : prev.activeStudentId;
      return {
        ...prev,
        students: remaining,
        activeStudentId: nextActive,
        lastSavedAt: new Date().toISOString(),
      };
    });
    setConfirmDeleteId(null);
  }

  function handleProcedureChange(newCode: ProcedureCode) {
    if (activeStudent.activated) return;
    updateActiveStudent((stu) => ({
      ...stu,
      procedureCode: newCode,
      auditTrail: [
        {
          id: createId('aud'),
          timestamp: new Date().toISOString(),
          action: 'Procedure Selected',
          details: `Section VI switched to Procedure ${newCode}: ${PROCEDURES_A_TO_L[newCode].title}`,
          actor: stu.metadata.examiner1Name.trim() || currentUser?.username || 'Examiner',
        },
        ...stu.auditTrail,
      ],
    }));
  }

  function handleToggleActivate() {
    const nowIso = new Date().toISOString();
    updateActiveStudent((stu) => {
      const nextActivated = !stu.activated;
      return {
        ...stu,
        activated: nextActivated,
        activatedAt: nextActivated ? nowIso : stu.activatedAt,
        auditTrail: [
          {
            id: createId('aud'),
            timestamp: nowIso,
            action: nextActivated ? 'Activated / Finalized' : 'Reopened for Editing',
            details: nextActivated
              ? `Evaluation finalized at ${activeTotals.finalTotal} / 100 marks.`
              : 'Evaluation reopened for editing.',
            actor: stu.metadata.examiner1Name.trim() || currentUser?.username || 'Examiner',
          },
          ...stu.auditTrail,
        ],
      };
    });
  }

  function handleLogAppeal() {
    if (!appealReason.trim()) {
      flashBanner('Please describe the student appeal or reclamation reason first.');
      return;
    }
    const nowIso = new Date().toISOString();
    const numericAdj = Math.round((Number(appealAdjustment) || 0) * 2) / 2;
    const newAppeal = {
      id: createId('apl'),
      submittedAt: nowIso,
      reason: appealReason.trim(),
      adjustment: numericAdj,
      status: appealStatus,
      concerns: [...appealConcerns],
      concernNotes: appealConcernNotes.trim(),
    };

    updateActiveStudent((stu) => ({
      ...stu,
      appeals: [newAppeal, ...stu.appeals],
      auditTrail: [
        {
          id: createId('aud'),
          timestamp: nowIso,
          action: stu.activated ? 'Post-Activation Reclamation Logged' : 'Appeal / Concern Logged',
          details: `Status: ${appealStatus} | Adjustment: ${numericAdj >= 0 ? `+${numericAdj}` : numericAdj} | ${appealReason.trim()}`,
          actor: stu.metadata.examiner1Name.trim() || currentUser?.username || 'Examiner',
        },
        ...stu.auditTrail,
      ],
    }));

    setAppealReason('');
    setAppealAdjustment('0');
    setAppealStatus('Adjusted');
    setAppealConcerns([]);
    setAppealConcernNotes('');
    flashBanner('Appeal / Reclamation logged with timestamped audit entry.');
  }

  async function copyText(text: string, successLabel: string) {
    try {
      await navigator.clipboard.writeText(text);
      flashBanner(successLabel);
    } catch {
      flashBanner('Clipboard unavailable — please use Download Student Report (.html).');
    }
  }

  const displayStudentName = activeStudent.metadata.studentName.trim() || 'Unnamed Student';
  const displayRegNo = activeStudent.metadata.registrationNumber.trim();
  const isStepVisible = (step: EvaluationStep) => appState.showAllSections || appState.activeStep === step;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col">
      {/* ====================================================================
          PERSISTENT STICKY HEADER — STUDENT NAME ALWAYS DISPLAYED
          ==================================================================== */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <div className="mx-auto max-w-6xl px-4 py-2.5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: Brand */}
            <div className="flex items-center gap-2.5 min-w-0">
              <img src="/favicon.ico" alt="" className="w-8 h-8 rounded-lg object-cover shrink-0 border border-[var(--border)]" />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm sm:text-base tracking-tight whitespace-nowrap">
                    LAPE Checklists
                  </span>
                  <span className="hidden sm:inline text-xs text-[var(--muted)] whitespace-nowrap">
                    · UR CMHS v2023
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)] truncate">
                  User: <strong className="text-[var(--text)]">{currentUser.username}</strong>
                  {currentUser.licenseNumber ? ` (${currentUser.licenseNumber})` : ''} · Auto-saved{' '}
                  {new Date(appState.lastSavedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

            {/* Center: ALWAYS-VISIBLE STUDENT IDENTIFICATION IN HEADER */}
            <div className="flex items-center gap-3 rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3.5 py-1.5 min-w-0 max-w-full">
              <UserCheck className="w-4 h-4 text-[var(--primary)] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs text-[var(--muted)] leading-none">Currently Evaluating Student</div>
                <div className="text-sm font-bold text-[var(--text)] truncate mt-0.5">
                  {displayStudentName}
                  {displayRegNo ? <span className="font-normal text-[var(--muted)]"> ({displayRegNo})</span> : null}
                </div>
              </div>
              <div className="pl-2.5 border-l border-[var(--border)] text-right shrink-0 tabular-nums">
                <div className="text-[11px] text-[var(--muted)] leading-none">Proc {activeStudent.procedureCode}</div>
                <div className="text-sm font-extrabold text-[var(--primary)] mt-0.5">
                  {activeTotals.finalTotal} / 100
                </div>
              </div>
            </div>

            {/* Right: Session & Utility Controls */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowGmailModal(true)}
                className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  googleToken && !needsGoogleAuth
                    ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)]'
                }`}
                title="Gmail — Send Reports & Inbox"
              >
                <Mail className="w-3.5 h-3.5" />
                <span className="hidden md:inline">
                  {googleToken && !needsGoogleAuth ? 'Gmail Connected' : 'Gmail'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setPrintMode('batch')}
                className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                title="Batch Print Summary"
              >
                <Printer className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Batch Print</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSettings(true)}
                className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-2.5 py-1.5 text-xs font-medium cursor-pointer"
                title="Account & Password Settings"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Password &amp; Settings</span>
              </button>

              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] cursor-pointer"
              >
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={triggerLockNow}
                className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-[var(--accent)] hover:opacity-90 text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock / Switch User</span>
              </button>
            </div>
          </div>

          {/* Multi-Student Shift Tab Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {appState.students.map((stu, idx) => {
              const stuTotals = calculateEvaluationTotals(stu);
              const isActive = stu.id === activeStudent.id;
              const label = stu.metadata.studentName.trim() || `Student ${idx + 1}`;
              return (
                <div key={stu.id} className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteId(null);
                      setAppState((prev) => ({ ...prev, activeStudentId: stu.id }));
                    }}
                    className={`inline-flex items-center gap-2 min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                        : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)] hover:border-[var(--primary)]'
                    }`}
                  >
                    <span className="truncate max-w-[140px]">{label}</span>
                    <span className="tabular-nums opacity-90">{stuTotals.finalTotal}/100</span>
                    {stu.activated ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-label="Activated" />
                    ) : null}
                  </button>

                  {appState.students.length > 1 && isActive ? (
                    confirmDeleteId === stu.id ? (
                      <div className="flex items-center gap-1 ml-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteStudent(stu.id)}
                          className="min-h-[30px] rounded-md bg-rose-600 text-white px-2 text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[30px] rounded-md border border-[var(--border)] px-2 text-xs cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(stu.id)}
                        aria-label={`Remove ${label}`}
                        className="ml-1 inline-flex items-center justify-center w-7 h-7 rounded-md text-[var(--muted)] hover:text-rose-600 hover:bg-[var(--surface-alt)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  ) : null}
                </div>
              );
            })}

            <button
              type="button"
              onClick={handleAddStudent}
              className="inline-flex items-center gap-1 min-h-[34px] rounded-lg border border-dashed border-[var(--primary)] px-3 py-1 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary)]/10 shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Student</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 space-y-6">
        {feedbackBanner ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-4 py-2.5 text-sm font-medium text-emerald-900 dark:text-emerald-200"
          >
            {feedbackBanner}
          </div>
        ) : null}

        {/* Evaluation Timer Bar */}
        <TimerBar
          timer={activeStudent.timer}
          onChangeTimer={(updater) =>
            updateActiveStudent((stu) => ({ ...stu, timer: updater(stu.timer) }))
          }
        />

        {/* Step Navigation + Single-Scroll Toggle */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Evaluation steps" className="flex flex-wrap items-center gap-1.5">
            {STEP_LABELS.map((item) => {
              const active = !appState.showAllSections && appState.activeStep === item.step;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() =>
                    setAppState((prev) => ({
                      ...prev,
                      activeStep: item.step,
                      showAllSections: false,
                    }))
                  }
                  className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-alt)]'
                  }`}
                >
                  <span>{item.short}</span>
                  {item.marks ? (
                    <span className="text-[11px] opacity-80 tabular-nums">({item.marks})</span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() =>
              setAppState((prev) => ({ ...prev, showAllSections: !prev.showAllSections }))
            }
            className={`inline-flex items-center gap-1.5 min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              appState.showAllSections
                ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{appState.showAllSections ? 'Showing All Sections' : 'Show All Sections'}</span>
          </button>
        </div>

        {/* Activated / Finalized Lock Notice */}
        {activeStudent.activated ? (
          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-emerald-950 dark:text-emerald-200">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>
                <strong>Activated / Finalized</strong> on{' '}
                {activeStudent.activatedAt ? new Date(activeStudent.activatedAt).toLocaleString() : '—'}. Scores are locked; use Step 5 to log a post-activation Reclamation or reopen if authorized.
              </span>
            </div>
            <button
              type="button"
              onClick={handleToggleActivate}
              className="min-h-[36px] rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white/80 dark:bg-black/20 px-3 py-1 text-xs font-semibold cursor-pointer"
            >
              Reopen Editing
            </button>
          </div>
        ) : null}

        {/* ==================================================================
            STEP 1: STUDENT IDENTIFICATION, SETTING & PROCEDURE A–L
            ================================================================== */}
        {isStepVisible(1) ? (
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  School of Nursing and Midwifery — Evaluation Tool (Version 2023)
                </h2>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Program:{' '}
                  {activeStudent.metadata.program
                    ? `${activeStudent.metadata.program} in Midwifery`
                    : 'Advanced Diploma or Bachelor (Optional)'}{' '}
                  · Student name updates immediately in the header across every step.
                </p>
              </div>
              <span className="rounded-lg bg-[var(--surface-alt)] border border-[var(--border)] px-3 py-1 text-xs font-semibold tabular-nums">
                Total: {activeTotals.finalTotal} / 100 marks
              </span>
            </div>

            <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>
                <strong>Confidentiality reminder:</strong> Keep all clinical client / patient details de-identified in notes and comments.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="stu-name" className="block text-sm font-medium mb-1">
                  Student Full Name <span className="text-[var(--accent)]">*</span>
                </label>
                <input
                  id="stu-name"
                  type="text"
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.studentName}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, studentName: e.target.value },
                    }))
                  }
                  placeholder="Enter student full name (displayed in header)"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div>
                <label htmlFor="stu-reg" className="block text-sm font-medium mb-1">
                  Student Registration Number
                </label>
                <input
                  id="stu-reg"
                  type="text"
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.registrationNumber}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, registrationNumber: e.target.value },
                    }))
                  }
                  placeholder="e.g., 223001234"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm tabular-nums disabled:opacity-70"
                />
              </div>

              <div>
                <span className="block text-sm font-medium mb-1">Clinical Setting</span>
                <div className="flex gap-2">
                  {(['Health Center', 'Hospital Ward'] as const).map((setting) => (
                    <button
                      key={setting}
                      type="button"
                      disabled={activeStudent.activated}
                      onClick={() =>
                        updateActiveStudent((stu) => ({
                          ...stu,
                          metadata: { ...stu.metadata, clinicalSettingType: setting },
                        }))
                      }
                      className={`flex-1 min-h-[44px] rounded-xl border text-sm font-medium px-3 py-2 cursor-pointer disabled:opacity-70 ${
                        activeStudent.metadata.clinicalSettingType === setting
                          ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
                      }`}
                    >
                      {setting}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="stu-facility" className="block text-sm font-medium mb-1">
                  Facility / Ward Name
                </label>
                <input
                  id="stu-facility"
                  type="text"
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.clinicalSettingName}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, clinicalSettingName: e.target.value },
                    }))
                  }
                  placeholder="e.g., Maternity / Labor Ward"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div>
                <label htmlFor="stu-acad-year" className="block text-sm font-medium mb-1">
                  Academic Year
                </label>
                <input
                  id="stu-acad-year"
                  type="text"
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.academicYear}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, academicYear: e.target.value },
                    }))
                  }
                  placeholder="e.g., 2025-2026"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div>
                <label htmlFor="stu-level" className="block text-sm font-medium mb-1">
                  Year / Level of Study
                </label>
                <input
                  id="stu-level"
                  type="text"
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.levelOfStudy}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, levelOfStudy: e.target.value },
                    }))
                  }
                  placeholder="e.g., Year 2 / Year 3"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="stu-from" className="block text-sm font-medium mb-1">
                    Placement From
                  </label>
                  <input
                    id="stu-from"
                    type="date"
                    disabled={activeStudent.activated}
                    value={activeStudent.metadata.placementFrom}
                    onChange={(e) =>
                      updateActiveStudent((stu) => ({
                        ...stu,
                        metadata: { ...stu.metadata, placementFrom: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm disabled:opacity-70"
                  />
                </div>
                <div>
                  <label htmlFor="stu-to" className="block text-sm font-medium mb-1">
                    Placement To
                  </label>
                  <input
                    id="stu-to"
                    type="date"
                    disabled={activeStudent.activated}
                    value={activeStudent.metadata.placementTo}
                    onChange={(e) =>
                      updateActiveStudent((stu) => ({
                        ...stu,
                        metadata: { ...stu.metadata, placementTo: e.target.value },
                      }))
                    }
                    className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm disabled:opacity-70"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium mb-1">Type of Evaluation</span>
                <div className="flex gap-2">
                  {(['Formative', 'Summative'] as const).map((evalType) => (
                    <button
                      key={evalType}
                      type="button"
                      disabled={activeStudent.activated}
                      onClick={() =>
                        updateActiveStudent((stu) => ({
                          ...stu,
                          metadata: { ...stu.metadata, evaluationType: evalType },
                        }))
                      }
                      className={`flex-1 min-h-[44px] rounded-xl border text-sm font-medium px-3 py-2 cursor-pointer disabled:opacity-70 ${
                        activeStudent.metadata.evaluationType === evalType
                          ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)] font-semibold'
                          : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
                      }`}
                    >
                      {evalType}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="stu-date" className="block text-sm font-medium mb-1">
                  Date of Evaluation
                </label>
                <input
                  id="stu-date"
                  type="date"
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.evaluationDate}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, evaluationDate: e.target.value },
                    }))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div>
                <label htmlFor="stu-duration" className="block text-sm font-medium mb-1">
                  Duration of Evaluation (minutes)
                </label>
                <input
                  id="stu-duration"
                  type="number"
                  min={5}
                  max={180}
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.durationMinutes}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, durationMinutes: Number(e.target.value) || 30 },
                    }))
                  }
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm tabular-nums disabled:opacity-70"
                />
              </div>

              <div className="md:col-span-2 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]/60 p-3.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-sm font-medium">
                      Program <span className="text-xs font-normal text-[var(--muted)]">(Optional)</span>
                    </span>
                    <p className="text-xs text-[var(--muted)]">
                      Choose Advanced Diploma or Bachelor if applicable, or leave unselected.
                    </p>
                  </div>
                  {activeStudent.metadata.program ? (
                    <button
                      type="button"
                      disabled={activeStudent.activated}
                      onClick={() =>
                        updateActiveStudent((stu) => ({
                          ...stu,
                          metadata: { ...stu.metadata, program: '' },
                        }))
                      }
                      className="text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] underline cursor-pointer disabled:opacity-50"
                    >
                      Clear selection
                    </button>
                  ) : null}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(['Advanced Diploma', 'Bachelor'] as const).map((programOption) => {
                    const isSelected = activeStudent.metadata.program === programOption;
                    return (
                      <button
                        key={programOption}
                        type="button"
                        aria-pressed={isSelected}
                        disabled={activeStudent.activated}
                        onClick={() =>
                          updateActiveStudent((stu) => ({
                            ...stu,
                            metadata: {
                              ...stu.metadata,
                              program: stu.metadata.program === programOption ? '' : programOption,
                            },
                          }))
                        }
                        className={`min-h-[44px] rounded-xl border text-sm font-medium px-3.5 py-2 cursor-pointer transition-colors disabled:opacity-70 ${
                          isSelected
                            ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)] font-semibold'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {programOption}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border)] space-y-2">
              <label htmlFor="proc-select" className="block text-sm font-semibold">
                Section VI — Clinical Case / Procedure Performed (A to L · 40 Marks)
              </label>
              <select
                id="proc-select"
                disabled={activeStudent.activated}
                value={activeStudent.procedureCode}
                onChange={(e) => handleProcedureChange(e.target.value as ProcedureCode)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm font-medium disabled:opacity-70"
              >
                {PROCEDURE_CODES.map((code) => (
                  <option key={code} value={code}>
                    Procedure {code}: {PROCEDURES_A_TO_L[code].title} (40 marks · {PROCEDURES_A_TO_L[code].timeLabel})
                  </option>
                ))}
              </select>
            </div>
          </section>
        ) : null}

        {/* ==================================================================
            STEP 2: SECTIONS I TO V (35 MARKS)
            ================================================================== */}
        {isStepVisible(2) ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold">
                Sections I–V: Preparation, Communication &amp; Case Presentation
              </h2>
              <span className="text-sm font-bold tabular-nums text-[var(--primary)]">
                Subtotal: {activeTotals.prepTotal} / 35
              </span>
            </div>
            {PREP_AND_CASE_SECTIONS.map((section) => (
              <RubricSectionCard
                key={section.roman}
                heading={`${section.roman}. ${section.title}`}
                fullMarks={section.fullMarks}
                timeLabel={section.timeLabel}
                items={section.items}
                scores={activeStudent.scores}
                itemNotes={activeStudent.itemNotes}
                obtainedMarks={sumSectionMarks(section, activeStudent.scores)}
                locked={activeStudent.activated}
                onScoreChange={(itemId, score) =>
                  updateActiveStudent((stu) => ({
                    ...stu,
                    scores: { ...stu.scores, [itemId]: score },
                  }))
                }
                onNoteChange={(itemId, note) =>
                  updateActiveStudent((stu) => ({
                    ...stu,
                    itemNotes: { ...stu.itemNotes, [itemId]: note },
                  }))
                }
              />
            ))}
          </div>
        ) : null}

        {/* ==================================================================
            STEP 3: SECTION VI — PROCEDURE A TO L (40 MARKS)
            ================================================================== */}
        {isStepVisible(3) ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base sm:text-lg font-bold">
                  Section VI: Clinical Procedure (40 Marks)
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  Switch procedure dynamically (A to L) without affecting general clinical sections.
                </p>
              </div>
              <select
                aria-label="Select procedure A to L"
                disabled={activeStudent.activated}
                value={activeStudent.procedureCode}
                onChange={(e) => handleProcedureChange(e.target.value as ProcedureCode)}
                className="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-semibold disabled:opacity-70"
              >
                {PROCEDURE_CODES.map((code) => (
                  <option key={code} value={code}>
                    {code}. {PROCEDURES_A_TO_L[code].title}
                  </option>
                ))}
              </select>
            </div>

            <RubricSectionCard
              heading={`VI. PROCEDURE ${activeProcedure.code}: ${activeProcedure.title}`}
              fullMarks={40}
              timeLabel={activeProcedure.timeLabel}
              items={activeProcedure.items}
              scores={activeStudent.scores}
              itemNotes={activeStudent.itemNotes}
              obtainedMarks={sumProcedureMarks(activeProcedure.code, activeStudent.scores)}
              locked={activeStudent.activated}
              onScoreChange={(itemId, score) =>
                updateActiveStudent((stu) => ({
                  ...stu,
                  scores: { ...stu.scores, [itemId]: score },
                }))
              }
              onNoteChange={(itemId, note) =>
                updateActiveStudent((stu) => ({
                  ...stu,
                  itemNotes: { ...stu.itemNotes, [itemId]: note },
                }))
              }
            />
          </div>
        ) : null}

        {/* ==================================================================
            STEP 4: SECTIONS VII TO XII (25 MARKS)
            ================================================================== */}
        {isStepVisible(4) ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold">
                Sections VII–XII: Behavior, Completion, Records, Theory &amp; Auto-Evaluation
              </h2>
              <span className="text-sm font-bold tabular-nums text-[var(--primary)]">
                Subtotal: {activeTotals.postTotal} / 25
              </span>
            </div>

            {POST_PROCEDURE_SECTIONS.map((section) => (
              <RubricSectionCard
                key={section.roman}
                heading={`${section.roman}. ${section.title}`}
                fullMarks={section.fullMarks}
                timeLabel={section.timeLabel}
                items={section.items}
                scores={activeStudent.scores}
                itemNotes={activeStudent.itemNotes}
                obtainedMarks={sumSectionMarks(section, activeStudent.scores)}
                locked={activeStudent.activated}
                onScoreChange={(itemId, score) =>
                  updateActiveStudent((stu) => ({
                    ...stu,
                    scores: { ...stu.scores, [itemId]: score },
                  }))
                }
                onNoteChange={(itemId, note) =>
                  updateActiveStudent((stu) => ({
                    ...stu,
                    itemNotes: { ...stu.itemNotes, [itemId]: note },
                  }))
                }
              />
            ))}
          </div>
        ) : null}

        {/* ==================================================================
            STEP 5: COMMENTS, FINALIZE, RECLAMATIONS & OFFLINE SHARING
            ================================================================== */}
        {isStepVisible(5) ? (
          <div className="space-y-6">
            {/* Summary Score Card */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">
                    Marks Summary — {displayStudentName}
                  </h2>
                  <p className="text-xs text-[var(--muted)]">
                    Procedure {activeProcedure.code}: {activeProcedure.title}
                  </p>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-xs text-[var(--muted)]">Final Total</div>
                  <div className="text-3xl font-extrabold text-[var(--primary)]">
                    {activeTotals.finalTotal} <span className="text-base font-semibold text-[var(--muted)]">/ 100</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3">
                  <div className="text-xs text-[var(--muted)]">Sections I–V</div>
                  <div className="font-bold tabular-nums mt-0.5">{activeTotals.prepTotal} / 35</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3">
                  <div className="text-xs text-[var(--muted)]">Section VI (Proc {activeProcedure.code})</div>
                  <div className="font-bold tabular-nums mt-0.5">{activeTotals.procedureTotal} / 40</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3">
                  <div className="text-xs text-[var(--muted)]">Sections VII–XII</div>
                  <div className="font-bold tabular-nums mt-0.5">{activeTotals.postTotal} / 25</div>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3">
                  <div className="text-xs text-[var(--muted)]">Appeal Adjustment</div>
                  <div className="font-bold tabular-nums mt-0.5">
                    {activeTotals.appealAdjustment >= 0
                      ? `+${activeTotals.appealAdjustment}`
                      : activeTotals.appealAdjustment}
                  </div>
                </div>
              </div>
            </section>

            {/* General Comments & Signatures */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
              <h3 className="text-base font-bold">General Comments &amp; Signatures</h3>

              <div>
                <label htmlFor="cmt-strengths" className="block text-sm font-medium mb-1">
                  Strengths
                </label>
                <textarea
                  id="cmt-strengths"
                  rows={3}
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.strengths}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, strengths: e.target.value },
                    }))
                  }
                  placeholder="Key clinical strengths demonstrated..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div>
                <label htmlFor="cmt-improve" className="block text-sm font-medium mb-1">
                  Area for improvements
                </label>
                <textarea
                  id="cmt-improve"
                  rows={3}
                  disabled={activeStudent.activated}
                  value={activeStudent.metadata.areasForImprovement}
                  onChange={(e) =>
                    updateActiveStudent((stu) => ({
                      ...stu,
                      metadata: { ...stu.metadata, areasForImprovement: e.target.value },
                    }))
                  }
                  placeholder="Constructive clinical improvement areas..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm disabled:opacity-70"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="sig-ex1" className="block text-sm font-medium mb-1">
                    Examiner 1 Name / Signature
                  </label>
                  <input
                    id="sig-ex1"
                    type="text"
                    disabled={activeStudent.activated}
                    value={activeStudent.metadata.examiner1Name}
                    onChange={(e) =>
                      updateActiveStudent((stu) => ({
                        ...stu,
                        metadata: { ...stu.metadata, examiner1Name: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm disabled:opacity-70"
                  />
                </div>
                <div>
                  <label htmlFor="sig-ex2" className="block text-sm font-medium mb-1">
                    Examiner 2 Name / Signature
                  </label>
                  <input
                    id="sig-ex2"
                    type="text"
                    disabled={activeStudent.activated}
                    value={activeStudent.metadata.examiner2Name}
                    onChange={(e) =>
                      updateActiveStudent((stu) => ({
                        ...stu,
                        metadata: { ...stu.metadata, examiner2Name: e.target.value },
                      }))
                    }
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm disabled:opacity-70"
                  />
                </div>
                <div>
                  <label htmlFor="sig-stu" className="block text-sm font-medium mb-1">
                    Student Name / Signature
                  </label>
                  <input
                    id="sig-stu"
                    type="text"
                    disabled={activeStudent.activated}
                    value={activeStudent.metadata.studentSignatureName}
                    onChange={(e) =>
                      updateActiveStudent((stu) => ({
                        ...stu,
                        metadata: { ...stu.metadata, studentSignatureName: e.target.value },
                      }))
                    }
                    placeholder={displayStudentName}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm disabled:opacity-70"
                  />
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleToggleActivate}
                  className={`inline-flex items-center gap-2 min-h-[44px] rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer ${
                    activeStudent.activated
                      ? 'border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]'
                      : 'bg-[var(--success)] text-white hover:opacity-90'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {activeStudent.activated ? 'Reopen Evaluation' : 'Activate / Finalize Evaluation'}
                  </span>
                </button>
              </div>
            </section>

            {/* Offline Share & Print */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-base font-bold">Share Student Report &amp; Print / PDF</h3>
                <p className="text-xs text-[var(--muted)] mt-0.5">
                  Students can view exported reports offline in read-only mode without an examiner password.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => downloadStudentReportHtml(activeStudent, activeExaminerName)}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white px-4 py-2 text-sm font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Student Report (.html)</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      buildShareLink(activeStudent, activeExaminerName),
                      'Copied #lape=... Student Report link.'
                    )
                  }
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>Copy #lape= Share Link</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    copyText(
                      buildPlainTextSummary(activeStudent, activeExaminerName),
                      'Copied plain-text evaluation summary.'
                    )
                  }
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  <ClipboardCopy className="w-4 h-4" />
                  <span>Copy Plain-Text Summary</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPrintMode('single')}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print / PDF (Single Student)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPrintMode('batch')}
                  className="inline-flex items-center gap-2 min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-4 py-2 text-sm font-medium cursor-pointer"
                >
                  <FileText className="w-4 h-4" />
                  <span>Batch Print ({appState.students.length} Students)</span>
                </button>
              </div>
            </section>

            {/* Gmail Integration (Send Evaluation Report & Read/Search Inbox) */}
            <GmailPanel
              activeStudent={activeStudent}
              examinerName={activeExaminerName}
              accessToken={googleToken}
              googleEmail={googleUser?.email ?? null}
              needsAuth={needsGoogleAuth}
              isLoggingIn={isGoogleLoggingIn}
              authError={googleAuthError}
              onLogin={handleGoogleLogin}
              onLogout={handleGoogleLogout}
              onAuthExpired={handleGoogleAuthExpired}
            />

            {/* Student Complaints, Appeals, Reclamations & Post-Appeal Procedure Concerns */}
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-[var(--accent)]" />
                <h3 className="text-base font-bold">
                  Complaints, Appeals, Reclamations &amp; Post-Appeal Procedure Concerns
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label htmlFor="appeal-reason" className="block text-sm font-medium mb-1">
                    Appeal / Reclamation Details
                  </label>
                  <input
                    id="appeal-reason"
                    type="text"
                    value={appealReason}
                    onChange={(e) => setAppealReason(e.target.value)}
                    placeholder="Record student appeal or post-activation reclamation reason..."
                    className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="appeal-adj" className="block text-sm font-medium mb-1">
                      Mark Adj. (+/-)
                    </label>
                    <input
                      id="appeal-adj"
                      type="number"
                      step={0.5}
                      min={-20}
                      max={20}
                      value={appealAdjustment}
                      onChange={(e) => setAppealAdjustment(e.target.value)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm tabular-nums"
                    />
                  </div>
                  <div>
                    <label htmlFor="appeal-status" className="block text-sm font-medium mb-1">
                      Review Status
                    </label>
                    <select
                      id="appeal-status"
                      value={appealStatus}
                      onChange={(e) => setAppealStatus(e.target.value as AppealStatus)}
                      className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2 text-sm"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Upheld">Upheld</option>
                      <option value="Adjusted">Adjusted</option>
                      <option value="Dismissed">Dismissed</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-medium">
                  Flag Post-Appeal Procedure Concerns (optional)
                </span>
                <div className="flex flex-wrap gap-2">
                  {PROCEDURE_CONCERN_FLAGS.map((flag) => {
                    const checked = appealConcerns.includes(flag);
                    return (
                      <button
                        key={flag}
                        type="button"
                        onClick={() =>
                          setAppealConcerns((prev) =>
                            checked ? prev.filter((f) => f !== flag) : [...prev, flag]
                          )
                        }
                        className={`min-h-[36px] rounded-lg border px-3 py-1 text-xs font-medium cursor-pointer ${
                          checked
                            ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)] font-semibold'
                            : 'border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]'
                        }`}
                      >
                        {flag}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={appealConcernNotes}
                  onChange={(e) => setAppealConcernNotes(e.target.value)}
                  placeholder="Additional notes on procedure concerns or remedial plan..."
                  className="w-full min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-1.5 text-sm"
                />
              </div>

              <button
                type="button"
                onClick={handleLogAppeal}
                className="inline-flex items-center gap-2 min-h-[42px] rounded-xl bg-[var(--accent)] hover:opacity-90 text-white px-4 py-2 text-sm font-semibold cursor-pointer"
              >
                <ListChecks className="w-4 h-4" />
                <span>Log Appeal / Reclamation &amp; Update Audit Trail</span>
              </button>

              {activeStudent.appeals.length > 0 ? (
                <div className="pt-3 border-t border-[var(--border)] space-y-2">
                  <h4 className="text-sm font-semibold">Recorded Appeals &amp; Concerns</h4>
                  {activeStudent.appeals.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold">
                          [{a.status}] Adjustment: {a.adjustment >= 0 ? `+${a.adjustment}` : a.adjustment} marks
                        </span>
                        <span className="text-[var(--muted)]">
                          {new Date(a.submittedAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--text)]">{a.reason}</p>
                      {a.concerns.length > 0 ? (
                        <p className="text-[var(--accent)] font-medium">
                          Concerns: {a.concerns.join(' · ')}
                        </p>
                      ) : null}
                      {a.concernNotes ? <p className="text-[var(--muted)]">{a.concernNotes}</p> : null}
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Timestamped Audit Trail */}
              <div className="pt-3 border-t border-[var(--border)] space-y-2">
                <h4 className="text-sm font-semibold">Timestamped Audit Trail</h4>
                <ul className="space-y-1.5 text-xs text-[var(--muted)]">
                  {activeStudent.auditTrail.map((entry) => (
                    <li key={entry.id} className="flex flex-wrap items-baseline justify-between gap-2">
                      <span>
                        <strong className="text-[var(--text)]">{entry.action}:</strong> {entry.details} ({entry.actor})
                      </span>
                      <span className="tabular-nums shrink-0">
                        {new Date(entry.timestamp).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>
        ) : null}

        {/* Step Footer Prev/Next Bar */}
        {!appState.showAllSections ? (
          <div className="no-print flex items-center justify-between pt-2">
            <button
              type="button"
              disabled={appState.activeStep === 1}
              onClick={() =>
                setAppState((prev) => ({
                  ...prev,
                  activeStep: Math.max(1, prev.activeStep - 1) as EvaluationStep,
                }))
              }
              className="min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Previous Step
            </button>

            <span className="text-xs text-[var(--muted)]">
              Evaluating: <strong className="text-[var(--text)]">{displayStudentName}</strong>
            </span>

            <button
              type="button"
              disabled={appState.activeStep === 5}
              onClick={() =>
                setAppState((prev) => ({
                  ...prev,
                  activeStep: Math.min(5, prev.activeStep + 1) as EvaluationStep,
                }))
              }
              className="min-h-[42px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white px-4 py-2 text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              Next Step
            </button>
          </div>
        ) : null}
      </main>

      {showGmailModal ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Gmail Workspace"
        >
          <div className="w-full max-w-4xl my-8 space-y-2">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setShowGmailModal(false)}
                aria-label="Close Gmail"
                className="inline-flex items-center gap-1.5 min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-semibold shadow-sm cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Close Gmail</span>
              </button>
            </div>
            <GmailPanel
              activeStudent={activeStudent}
              examinerName={activeExaminerName}
              accessToken={googleToken}
              googleEmail={googleUser?.email ?? null}
              needsAuth={needsGoogleAuth}
              isLoggingIn={isGoogleLoggingIn}
              authError={googleAuthError}
              onLogin={handleGoogleLogin}
              onLogout={handleGoogleLogout}
              onAuthExpired={handleGoogleAuthExpired}
            />
          </div>
        </div>
      ) : null}

      {showSettings ? (
        <SettingsModal
          currentUser={currentUser}
          idleTimeoutMinutes={appState.idleTimeoutMinutes}
          onUpdateTimeout={(mins) =>
            setAppState((prev) => ({ ...prev, idleTimeoutMinutes: mins }))
          }
          onUpdateUser={(updatedUser) =>
            setAppState((prev) => ({
              ...prev,
              users: prev.users.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
              lastSavedAt: new Date().toISOString(),
            }))
          }
          onClose={() => setShowSettings(false)}
        />
      ) : null}
    </div>
  );
}
