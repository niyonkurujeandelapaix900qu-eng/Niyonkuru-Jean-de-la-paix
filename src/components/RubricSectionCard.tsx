import { MessageSquarePlus, Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { roundHalf } from '../data/rubric2023';
import { RubricItem } from '../types/evaluation';

interface RubricSectionCardProps {
  heading: string;
  fullMarks: number;
  timeLabel?: string;
  items: RubricItem[];
  scores: Record<string, number>;
  itemNotes: Record<string, string>;
  obtainedMarks: number;
  locked: boolean;
  onScoreChange: (itemId: string, newScore: number) => void;
  onNoteChange: (itemId: string, note: string) => void;
}

export function RubricSectionCard({
  heading,
  fullMarks,
  timeLabel,
  items,
  scores,
  itemNotes,
  obtainedMarks,
  locked,
  onScoreChange,
  onNoteChange,
}: RubricSectionCardProps) {
  const [openNoteIds, setOpenNoteIds] = useState<Record<string, boolean>>({});

  function adjustScore(item: RubricItem, delta: number) {
    if (locked) return;
    const current = scores[item.id] ?? 0;
    const next = roundHalf(Math.min(item.maxMarks, Math.max(0, current + delta)));
    onScoreChange(item.id, next);
  }

  function setExactScore(item: RubricItem, val: number) {
    if (locked) return;
    const next = roundHalf(Math.min(item.maxMarks, Math.max(0, val)));
    onScoreChange(item.id, next);
  }

  let lastGroup: string | undefined;

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden print-avoid-break">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[var(--surface-alt)] px-4 sm:px-5 py-3.5 border-b border-[var(--border)]">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text)]">{heading}</h3>
          {timeLabel ? (
            <p className="text-xs text-[var(--muted)] mt-0.5">Recommended time: {timeLabel}</p>
          ) : null}
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm font-bold tabular-nums">
          <span className="text-[var(--primary)]">{obtainedMarks}</span>
          <span className="text-[var(--muted)]">/ {fullMarks}</span>
        </div>
      </div>

      <div className="divide-y divide-[var(--border)]">
        {items.map((item) => {
          const currentScore = scores[item.id] ?? 0;
          const noteValue = itemNotes[item.id] ?? '';
          const noteExpanded = Boolean(openNoteIds[item.id] || noteValue.trim().length > 0);
          const showGroupHeader = Boolean(item.group && item.group !== lastGroup);
          lastGroup = item.group;

          return (
            <div key={item.id}>
              {showGroupHeader ? (
                <div className="bg-[var(--bg)] px-4 sm:px-5 py-2 text-xs font-semibold text-[var(--primary)] border-b border-[var(--border)]">
                  {item.group}
                </div>
              ) : null}

              <div className="px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[var(--text)] leading-snug">{item.label}</p>
                  <div className="mt-1 flex items-center gap-3 text-xs text-[var(--muted)]">
                    <span className="tabular-nums">Full marks: {item.maxMarks}</span>
                    {!locked ? (
                      <button
                        type="button"
                        onClick={() =>
                          setOpenNoteIds((prev) => ({ ...prev, [item.id]: !noteExpanded }))
                        }
                        className="inline-flex items-center gap-1 text-[var(--primary)] hover:underline cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>{noteExpanded ? 'Observation note' : 'Add note'}</span>
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={locked || currentScore <= 0}
                    onClick={() => setExactScore(item, 0)}
                    className="min-h-[36px] rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-2 text-xs font-medium text-[var(--muted)] disabled:opacity-40 cursor-pointer"
                    title="Set to 0"
                  >
                    0
                  </button>

                  <button
                    type="button"
                    disabled={locked || currentScore <= 0}
                    onClick={() => adjustScore(item, -0.5)}
                    aria-label={`Decrease score for ${item.label} by 0.5`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] hover:bg-[var(--border)]/50 disabled:opacity-40 cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>

                  <div className="min-w-[74px] text-center font-mono text-sm font-bold tabular-nums px-1">
                    {currentScore} / {item.maxMarks}
                  </div>

                  <button
                    type="button"
                    disabled={locked || currentScore >= item.maxMarks}
                    onClick={() => adjustScore(item, 0.5)}
                    aria-label={`Increase score for ${item.label} by 0.5`}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] hover:bg-[var(--border)]/50 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    disabled={locked || currentScore >= item.maxMarks}
                    onClick={() => setExactScore(item, item.maxMarks)}
                    className="min-h-[36px] rounded-lg border border-[var(--primary)]/30 bg-[var(--primary)]/10 hover:bg-[var(--primary)]/20 px-2.5 text-xs font-semibold text-[var(--primary)] disabled:opacity-40 cursor-pointer"
                    title="Award full marks"
                  >
                    Full
                  </button>
                </div>
              </div>

              {noteExpanded ? (
                <div className="px-4 sm:px-5 pb-3.5">
                  <input
                    type="text"
                    disabled={locked}
                    value={noteValue}
                    onChange={(e) => onNoteChange(item.id, e.target.value)}
                    placeholder="Observation / feedback (keep client details de-identified)..."
                    className="w-full min-h-[38px] rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] disabled:opacity-70"
                  />
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
