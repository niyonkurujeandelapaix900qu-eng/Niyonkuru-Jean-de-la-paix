import { AlertTriangle, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { StudentTimerState } from '../types/evaluation';

interface TimerBarProps {
  timer: StudentTimerState;
  onChangeTimer: (updater: (prev: StudentTimerState) => StudentTimerState) => void;
}

const PRESETS = [15, 30, 45, 60];

export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TimerBar({ timer, onChangeTimer }: TimerBarProps) {
  const [customMinutes, setCustomMinutes] = useState(String(timer.presetMinutes));

  const isTenMinWarning = timer.remainingSeconds > 0 && timer.remainingSeconds <= 10 * 60;
  const isExpired = timer.remainingSeconds === 0;

  function selectPreset(mins: number) {
    onChangeTimer(() => ({
      presetMinutes: mins,
      remainingSeconds: mins * 60,
      isRunning: false,
      lastTickAt: null,
      tenMinAlertDismissed: false,
    }));
    setCustomMinutes(String(mins));
  }

  function applyCustom() {
    const parsed = Math.max(1, Math.min(180, Math.round(Number(customMinutes) || 30)));
    selectPreset(parsed);
  }

  function addExtension(extraMins: number) {
    onChangeTimer((prev) => ({
      ...prev,
      presetMinutes: prev.presetMinutes + extraMins,
      remainingSeconds: prev.remainingSeconds + extraMins * 60,
      tenMinAlertDismissed: false,
    }));
  }

  return (
    <div className="no-print rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 border text-sm font-bold tabular-nums ${
              isExpired
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                : isTenMinWarning
                ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]'
            }`}
          >
            <Clock className="w-4 h-4 shrink-0" />
            <span>Time left: {formatSeconds(timer.remainingSeconds)}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChangeTimer((prev) => ({
                  ...prev,
                  isRunning: prev.remainingSeconds > 0 ? !prev.isRunning : false,
                  lastTickAt: !prev.isRunning ? Date.now() : null,
                }))
              }
              className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white text-xs font-semibold px-3 py-1.5 transition-colors cursor-pointer"
            >
              {timer.isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{timer.isRunning ? 'Pause' : 'Start'}</span>
            </button>

            <button
              type="button"
              onClick={() => selectPreset(timer.presetMinutes)}
              aria-label="Reset timer"
              className="inline-flex items-center gap-1 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] text-xs font-medium px-2.5 py-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PRESETS.map((mins) => (
            <button
              key={mins}
              type="button"
              onClick={() => selectPreset(mins)}
              className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-semibold border transition-colors cursor-pointer ${
                timer.presetMinutes === mins
                  ? 'border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              {mins}m
            </button>
          ))}

          <div className="flex items-center gap-1 ml-1">
            <input
              type="number"
              min={1}
              max={180}
              aria-label="Custom timer minutes"
              value={customMinutes}
              onChange={(e) => setCustomMinutes(e.target.value)}
              className="w-16 min-h-[36px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs text-center tabular-nums"
            />
            <button
              type="button"
              onClick={applyCustom}
              className="min-h-[36px] rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] hover:bg-[var(--border)]/40 px-2.5 py-1 text-xs font-medium cursor-pointer"
            >
              Set
            </button>
          </div>

          <button
            type="button"
            onClick={() => addExtension(5)}
            className="min-h-[36px] rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--primary)] cursor-pointer"
          >
            +5m
          </button>
          <button
            type="button"
            onClick={() => addExtension(10)}
            className="min-h-[36px] rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-semibold text-[var(--primary)] cursor-pointer"
          >
            +10m
          </button>
        </div>
      </div>

      {isTenMinWarning && !timer.tenMinAlertDismissed ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            10-minute alert: {formatSeconds(timer.remainingSeconds)} remaining in this evaluation.
          </span>
          <button
            type="button"
            onClick={() => onChangeTimer((prev) => ({ ...prev, tenMinAlertDismissed: true }))}
            className="underline font-semibold cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {isExpired ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2 text-xs font-medium text-rose-900 dark:text-rose-200"
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            Evaluation timer reached 00:00. Use +5m or +10m if clinical circumstances require extra time.
          </span>
        </div>
      ) : null}
    </div>
  );
}
