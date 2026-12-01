import { CheckCircle2, KeyRound, Timer, User, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ExaminerUser } from '../types/evaluation';
import { generateSaltHex, hashPassword, verifyPassword } from '../utils/crypto';
import { PasswordInput } from './PasswordInput';

interface SettingsModalProps {
  currentUser: ExaminerUser;
  idleTimeoutMinutes: number;
  onUpdateTimeout: (minutes: number) => void;
  onUpdateUser: (updated: ExaminerUser) => void;
  onClose: () => void;
}

export function SettingsModal({
  currentUser,
  idleTimeoutMinutes,
  onUpdateTimeout,
  onUpdateUser,
  onClose,
}: SettingsModalProps) {
  const [licenseNumber, setLicenseNumber] = useState(currentUser.licenseNumber ?? '');
  const [licenseSaved, setLicenseSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  function handleSaveLicense(e: FormEvent) {
    e.preventDefault();
    onUpdateUser({
      ...currentUser,
      licenseNumber: licenseNumber.trim() || undefined,
      updatedAt: new Date().toISOString(),
    });
    setLicenseSaved(true);
    window.setTimeout(() => setLicenseSaved(false), 2500);
  }

  async function handlePasswordChange(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    setBusy(true);
    try {
      const valid = await verifyPassword(
        currentPassword,
        currentUser.passwordSalt,
        currentUser.passwordHash
      );
      if (!valid) {
        setError('Current password is incorrect.');
        return;
      }
      if (newPassword.length < 4) {
        setError('New password must be at least 4 characters.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New passwords do not match.');
        return;
      }

      const salt = generateSaltHex();
      const hash = await hashPassword(newPassword, salt);
      onUpdateUser({
        ...currentUser,
        passwordHash: hash,
        passwordSalt: salt,
        updatedAt: new Date().toISOString(),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Password updated successfully. Your saved evaluations remain unchanged.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-6 space-y-6 my-8">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
          <h2 id="settings-modal-title" className="text-lg font-bold">
            Examiner Account &amp; Password Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl border border-[var(--border)] hover:bg-[var(--surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active User Profile & Optional Licensing Number */}
        <form
          onSubmit={handleSaveLicense}
          className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-4 text-sm space-y-3"
        >
          <div className="flex items-center gap-2 font-semibold text-[var(--text)]">
            <User className="w-4 h-4 text-[var(--primary)]" />
            <span>Signed-In Examiner Account</span>
          </div>
          <div className="text-[var(--muted)] space-y-1">
            <p>
              <strong className="text-[var(--text)]">Name:</strong> {currentUser.username}
            </p>
            <p>
              <strong className="text-[var(--text)]">Telephone:</strong> {currentUser.telephone}
            </p>
          </div>

          <div>
            <label htmlFor="set-license" className="block text-xs font-medium mb-1">
              Licensing Number <span className="text-[var(--muted)]">(optional)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="set-license"
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="Optional NCNM / license no."
                className="flex-1 min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              />
              <button
                type="submit"
                className="min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--bg)] px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                {licenseSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </form>

        {/* Idle Auto-Lock Timeout */}
        <section className="space-y-2">
          <label htmlFor="idle-timeout-select" className="flex items-center gap-2 text-sm font-semibold">
            <Timer className="w-4 h-4 text-[var(--primary)]" />
            <span>Automatic Idle Lock Timeout</span>
          </label>
          <select
            id="idle-timeout-select"
            value={idleTimeoutMinutes}
            onChange={(e) => onUpdateTimeout(Number(e.target.value))}
            className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
          >
            <option value={1}>1 minute of inactivity</option>
            <option value={3}>3 minutes of inactivity</option>
            <option value={5}>5 minutes of inactivity (Recommended)</option>
            <option value={10}>10 minutes of inactivity</option>
            <option value={15}>15 minutes of inactivity</option>
          </select>
          <p className="text-xs text-[var(--muted)]">
            When idle time expires, the screen locks automatically and preserves your current student, step, and scroll position.
          </p>
        </section>

        {/* Password Settings */}
        <form onSubmit={handlePasswordChange} className="space-y-3.5 pt-2 border-t border-[var(--border)]">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="w-4 h-4 text-[var(--primary)]" />
            <span>Password Settings</span>
          </div>

          {success ? (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          ) : null}

          {error ? (
            <div className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2.5 text-xs text-rose-900 dark:text-rose-200">
              {error}
            </div>
          ) : null}

          <PasswordInput
            id="chg-current"
            label="Current Password / PIN"
            value={currentPassword}
            onChange={setCurrentPassword}
            autoComplete="current-password"
          />

          <PasswordInput
            id="chg-new"
            label="New Password / PIN"
            value={newPassword}
            onChange={setNewPassword}
            autoComplete="new-password"
            placeholder="Minimum 4 characters"
          />

          <PasswordInput
            id="chg-confirm"
            label="Confirm New Password / PIN"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
          />

          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[44px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white font-semibold text-sm px-4 py-2.5 transition-colors cursor-pointer"
          >
            {busy ? 'Updating Password...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
