import { CheckCircle2, KeyRound, Lock, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ExaminerUser } from '../types/evaluation';
import { generateSaltHex, hashPassword, verifyPassword } from '../utils/crypto';
import { createId } from '../utils/storage';
import { PasswordInput } from './PasswordInput';

interface AuthGateProps {
  users: ExaminerUser[];
  lockedUser: ExaminerUser | null;
  activeStudentSummary: string;
  studentCount: number;
  onRegisterUser: (newUser: ExaminerUser) => void;
  onSignInUser: (userId: string) => void;
  onPasswordRecovered: (updatedUser: ExaminerUser) => void;
}

type AuthMode = 'signin' | 'register' | 'forgot';

export function AuthGate({
  users,
  lockedUser,
  activeStudentSummary,
  studentCount,
  onRegisterUser,
  onSignInUser,
  onPasswordRecovered,
}: AuthGateProps) {
  const [mode, setMode] = useState<AuthMode>(users.length > 0 ? 'signin' : 'register');

  // Sign In state
  const [signInUsername, setSignInUsername] = useState<string>(
    lockedUser?.username ?? (users[0]?.username ?? '')
  );
  const [signInPassword, setSignInPassword] = useState('');

  // Registration state (any examiner / user can register)
  const [regUsername, setRegUsername] = useState('');
  const [regTelephone, setRegTelephone] = useState('');
  const [regLicenseNumber, setRegLicenseNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Forgot password recovery state
  const [recUsername, setRecUsername] = useState(lockedUser?.username ?? '');
  const [recTelephone, setRecTelephone] = useState('');
  const [recNewPassword, setRecNewPassword] = useState('');
  const [recConfirmPassword, setRecConfirmPassword] = useState('');

  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const norm = (val: string) => val.trim().toLowerCase();

  async function handleSignInSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const matchedUser = users.find((u) => norm(u.username) === norm(signInUsername));
    if (!matchedUser) {
      setError('Examiner / user account not found. Check your username or register as a new user.');
      return;
    }

    setBusy(true);
    try {
      const valid = await verifyPassword(
        signInPassword,
        matchedUser.passwordSalt,
        matchedUser.passwordHash
      );
      if (!valid) {
        setError('Incorrect password or PIN. Please try again or use Forgot Password.');
        return;
      }
      setSignInPassword('');
      onSignInUser(matchedUser.id);
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const trimmedName = regUsername.trim();
    const trimmedTel = regTelephone.trim();
    if (!trimmedName || !trimmedTel) {
      setError('Please enter your full name / username and telephone number.');
      return;
    }
    if (users.some((u) => norm(u.username) === norm(trimmedName))) {
      setError('An account with that name already exists. Please sign in or use a distinct username.');
      return;
    }
    if (regPassword.length < 4) {
      setError('Password / PIN must be at least 4 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const salt = generateSaltHex();
      const hash = await hashPassword(regPassword, salt);
      const nowIso = new Date().toISOString();
      const newUser: ExaminerUser = {
        id: createId('usr'),
        username: trimmedName,
        telephone: trimmedTel,
        licenseNumber: regLicenseNumber.trim() || undefined,
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setRegPassword('');
      setRegConfirmPassword('');
      onRegisterUser(newUser);
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    const matchedUser = users.find(
      (u) => norm(u.username) === norm(recUsername) && norm(u.telephone) === norm(recTelephone)
    );
    if (!matchedUser) {
      setError('Username and telephone number do not match any user account on this device.');
      return;
    }
    if (recNewPassword.length < 4) {
      setError('New password / PIN must be at least 4 characters.');
      return;
    }
    if (recNewPassword !== recConfirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const salt = generateSaltHex();
      const hash = await hashPassword(recNewPassword, salt);
      onPasswordRecovered({
        ...matchedUser,
        passwordHash: hash,
        passwordSalt: salt,
        updatedAt: new Date().toISOString(),
      });
      setSignInUsername(matchedUser.username);
      setRecNewPassword('');
      setRecConfirmPassword('');
      setRecTelephone('');
      setInfoMessage('Password reset successfully. Saved student evaluations remain intact.');
      setMode('signin');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-sm p-6 sm:p-8">
        <div className="flex items-start gap-3 pb-5 mb-5 border-b border-[var(--border)]">
          <div className="w-11 h-11 rounded-xl bg-[var(--primary)] text-white flex items-center justify-center shrink-0">
            {mode === 'register' ? (
              <UserPlus className="w-5 h-5" />
            ) : mode === 'forgot' ? (
              <KeyRound className="w-5 h-5" />
            ) : (
              <Lock className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-[var(--primary)]">
              University of Rwanda · CMHS · Department of Midwifery
            </p>
            <h1 className="text-xl font-bold tracking-tight mt-0.5">
              {mode === 'register'
                ? 'Examiner / User Registration'
                : mode === 'forgot'
                ? 'Offline Password Recovery'
                : lockedUser
                ? 'Session Locked — Examiner Sign In'
                : 'Examiner Sign In'}
            </h1>
            <p className="text-xs text-[var(--muted)] mt-1">
              UR Midwifery Clinical Evaluation Tool (Version 2023)
            </p>
          </div>
        </div>

        {/* Mode Switch Tabs: Any examiner can Sign In or Register as a User */}
        {mode !== 'forgot' ? (
          <div className="grid grid-cols-2 gap-2 mb-5 p-1 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]">
            <button
              type="button"
              disabled={users.length === 0}
              onClick={() => {
                setError('');
                setInfoMessage('');
                setMode('signin');
              }}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                mode === 'signin'
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs border border-[var(--border)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>Sign In ({users.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setInfoMessage('');
                setMode('register');
              }}
              className={`inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                mode === 'register'
                  ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs border border-[var(--border)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>Register Examiner</span>
            </button>
          </div>
        ) : null}

        {infoMessage ? (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-3 text-sm text-emerald-900 dark:text-emerald-200"
          >
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{infoMessage}</span>
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-3 text-sm text-rose-900 dark:text-rose-200"
          >
            {error}
          </div>
        ) : null}

        {/* SIGN IN MODE */}
        {mode === 'signin' && users.length > 0 ? (
          <form onSubmit={handleSignInSubmit} className="space-y-4">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] px-4 py-2.5 text-xs text-[var(--muted)] flex items-center justify-between gap-2">
              <span>
                Saved Session ({studentCount} {studentCount === 1 ? 'student' : 'students'})
              </span>
              <span className="truncate max-w-[220px] font-semibold text-[var(--text)]">
                {activeStudentSummary}
              </span>
            </div>

            <div>
              <label htmlFor="signin-user" className="block text-sm font-medium mb-1.5">
                Examiner / User Name
              </label>
              {users.length > 1 ? (
                <select
                  id="signin-user"
                  value={signInUsername}
                  onChange={(e) => setSignInUsername(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.username}>
                      {u.username}
                      {u.licenseNumber ? ` (License: ${u.licenseNumber})` : ''}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="signin-user"
                  type="text"
                  required
                  value={signInUsername}
                  onChange={(e) => setSignInUsername(e.target.value)}
                  placeholder="Enter your registered name"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              )}
            </div>

            <PasswordInput
              id="signin-password"
              label="Password / PIN"
              value={signInPassword}
              onChange={setSignInPassword}
              autoComplete="current-password"
              placeholder="Enter your password"
            />

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-semibold text-sm px-4 py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Verifying...' : lockedUser ? 'Unlock & Continue' : 'Sign In & Open Workspace'}
            </button>

            <div className="flex items-center justify-between pt-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMessage('');
                  setRecUsername(signInUsername);
                  setMode('forgot');
                }}
                className="text-[var(--primary)] hover:underline font-medium cursor-pointer"
              >
                Forgot Password?
              </button>
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
                <ShieldCheck className="w-4 h-4 text-[var(--success)]" />
                Auto-saved locally
              </span>
            </div>
          </form>
        ) : null}

        {/* REGISTER MODE (Anyone can register as an examiner/user) */}
        {mode === 'register' ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-4">
            <p className="text-sm text-[var(--muted)]">
              Any examiner or evaluator can register an account on this device to protect clinical evaluations with a password.
            </p>

            <div>
              <label htmlFor="reg-username" className="block text-sm font-medium mb-1.5">
                Examiner / User Full Name <span className="text-[var(--accent)]">*</span>
              </label>
              <input
                id="reg-username"
                type="text"
                required
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                placeholder="e.g., Mukamana Alice"
                className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-tel" className="block text-sm font-medium mb-1.5">
                  Telephone Number <span className="text-[var(--accent)]">*</span>
                </label>
                <input
                  id="reg-tel"
                  type="tel"
                  required
                  value={regTelephone}
                  onChange={(e) => setRegTelephone(e.target.value)}
                  placeholder="07xxxxxxxx"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>

              <div>
                <label htmlFor="reg-license" className="block text-sm font-medium mb-1.5">
                  Licensing Number <span className="text-xs font-normal text-[var(--muted)]">(if any)</span>
                </label>
                <input
                  id="reg-license"
                  type="text"
                  value={regLicenseNumber}
                  onChange={(e) => setRegLicenseNumber(e.target.value)}
                  placeholder="Optional NCNM / license no."
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </div>

            <PasswordInput
              id="reg-password"
              label="Password / PIN"
              value={regPassword}
              onChange={setRegPassword}
              autoComplete="new-password"
              placeholder="Minimum 4 characters"
              helperText="Use the eye icon to view or hide your password while typing."
            />

            <PasswordInput
              id="reg-confirm"
              label="Confirm Password / PIN"
              value={regConfirmPassword}
              onChange={setRegConfirmPassword}
              autoComplete="new-password"
              placeholder="Re-enter password / PIN"
            />

            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[44px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-semibold text-sm px-4 py-2.5 transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Creating Account...' : 'Register Examiner & Start'}
            </button>
          </form>
        ) : null}

        {/* FORGOT PASSWORD MODE */}
        {mode === 'forgot' && users.length > 0 ? (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <p className="text-sm text-[var(--muted)]">
              Verify your registered name and telephone number to set a new password. Saved student evaluations will not be deleted.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="rec-username" className="block text-sm font-medium mb-1.5">
                  Examiner / User Name
                </label>
                <input
                  id="rec-username"
                  type="text"
                  required
                  value={recUsername}
                  onChange={(e) => setRecUsername(e.target.value)}
                  placeholder="Your registered name"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>

              <div>
                <label htmlFor="rec-tel" className="block text-sm font-medium mb-1.5">
                  Registered Telephone
                </label>
                <input
                  id="rec-tel"
                  type="tel"
                  required
                  value={recTelephone}
                  onChange={(e) => setRecTelephone(e.target.value)}
                  placeholder="07xxxxxxxx"
                  className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </div>
            </div>

            <PasswordInput
              id="rec-new-pass"
              label="New Password / PIN"
              value={recNewPassword}
              onChange={setRecNewPassword}
              autoComplete="new-password"
              placeholder="Minimum 4 characters"
            />

            <PasswordInput
              id="rec-confirm-pass"
              label="Confirm New Password / PIN"
              value={recConfirmPassword}
              onChange={setRecConfirmPassword}
              autoComplete="new-password"
              placeholder="Re-enter new password"
            />

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer"
              >
                {busy ? 'Resetting...' : 'Reset Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setMode('signin');
                }}
                className="min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-sm font-medium px-4 py-2.5 cursor-pointer"
              >
                Back to Sign In
              </button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
