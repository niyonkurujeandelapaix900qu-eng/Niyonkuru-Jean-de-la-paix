import { ArrowLeft, Printer } from 'lucide-react';
import {
  calculateEvaluationTotals,
  POST_PROCEDURE_SECTIONS,
  PREP_AND_CASE_SECTIONS,
  PROCEDURES_A_TO_L,
  sumProcedureMarks,
  sumSectionMarks,
} from '../data/rubric2023';
import { SharedStudentReport, StudentEvaluation } from '../types/evaluation';

interface SharedReportViewProps {
  report: SharedStudentReport;
  onExitReportMode?: () => void;
}

export function SharedReportView({ report, onExitReportMode }: SharedReportViewProps) {
  const proc = PROCEDURES_A_TO_L[report.procedureCode];
  const allSections = [
    ...PREP_AND_CASE_SECTIONS.map((s) => ({
      heading: `${s.roman}. ${s.title}`,
      fullMarks: s.fullMarks,
      obtained: sumSectionMarks(s, report.scores),
      items: s.items,
    })),
    {
      heading: `VI. PROCEDURE ${proc.code}: ${proc.title}`,
      fullMarks: 40,
      obtained: sumProcedureMarks(proc.code, report.scores),
      items: proc.items,
    },
    ...POST_PROCEDURE_SECTIONS.map((s) => ({
      heading: `${s.roman}. ${s.title}`,
      fullMarks: s.fullMarks,
      obtained: sumSectionMarks(s, report.scores),
      items: s.items,
    })),
  ];

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] py-6 px-4">
      <div className="mx-auto max-w-4xl space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          {onExitReportMode ? (
            <button
              type="button"
              onClick={onExitReportMode}
              className="inline-flex items-center gap-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-alt)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Open Examiner Workspace</span>
            </button>
          ) : (
            <span className="text-sm font-semibold text-[var(--primary)]">
              Offline Student Report (Read-Only)
            </span>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[var(--primary)] text-white px-4 py-2 text-sm font-semibold hover:bg-[var(--primary-dark)] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print / Save PDF</span>
          </button>
        </div>

        <article className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
          <header className="border-b border-[var(--border)] pb-4">
            <p className="text-xs font-semibold text-[var(--primary)]">
              University of Rwanda · College of Medicine and Health Sciences · Department of Midwifery
            </p>
            <h1 className="text-xl font-bold mt-1">
              Midwifery Clinical Evaluation Tool (Version 2023) — Student Report
            </h1>
            <p className="text-xs text-[var(--muted)] mt-1">
              {report.metadata.program ? `Program: ${report.metadata.program} in Midwifery · ` : ''}
              Status: {report.activated ? 'Activated / Finalized' : 'Draft'}
            </p>
          </header>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-4 text-sm">
            <div>
              <span className="text-xs text-[var(--muted)] block">Student Name</span>
              <span className="font-semibold">{report.metadata.studentName || '—'}</span>
            </div>
            <div>
              <span className="text-xs text-[var(--muted)] block">Registration Number</span>
              <span className="font-semibold tabular-nums">
                {report.metadata.registrationNumber || '—'}
              </span>
            </div>
            {report.metadata.program ? (
              <div>
                <span className="text-xs text-[var(--muted)] block">Program</span>
                <span className="font-semibold">{report.metadata.program}</span>
              </div>
            ) : null}
            <div>
              <span className="text-xs text-[var(--muted)] block">Clinical Setting</span>
              <span className="font-semibold">
                {report.metadata.clinicalSettingType}
                {report.metadata.clinicalSettingName ? ` (${report.metadata.clinicalSettingName})` : ''}
              </span>
            </div>
            <div>
              <span className="text-xs text-[var(--muted)] block">Academic Year / Level</span>
              <span className="font-semibold">
                {report.metadata.academicYear || '—'} / {report.metadata.levelOfStudy || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[var(--muted)] block">Type &amp; Date</span>
              <span className="font-semibold">
                {report.metadata.evaluationType} · {report.metadata.evaluationDate || '—'}
              </span>
            </div>
            <div>
              <span className="text-xs text-[var(--muted)] block">Examiner</span>
              <span className="font-semibold">{report.examinerName}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--primary)] text-white px-5 py-3.5">
            <div>
              <p className="text-xs opacity-90">Section VI Procedure {report.procedureCode}</p>
              <p className="text-sm font-bold">{proc.title}</p>
            </div>
            <div className="text-right tabular-nums">
              <p className="text-xs opacity-90">Final Marks Obtained</p>
              <p className="text-2xl font-bold">{report.finalTotal} / 100</p>
            </div>
          </div>

          <div className="space-y-5">
            {allSections.map((sec) => (
              <div key={sec.heading} className="print-avoid-break">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-1.5 mb-2">
                  <h2 className="text-sm font-bold">{sec.heading}</h2>
                  <span className="text-sm font-bold tabular-nums">
                    {sec.obtained} / {sec.fullMarks}
                  </span>
                </div>
                <table className="w-full text-xs sm:text-sm border-collapse">
                  <thead>
                    <tr className="bg-[var(--surface-alt)] text-left">
                      <th className="border border-[var(--border)] px-3 py-1.5 font-semibold">Aspect</th>
                      <th className="border border-[var(--border)] px-3 py-1.5 font-semibold text-right w-20">
                        Full
                      </th>
                      <th className="border border-[var(--border)] px-3 py-1.5 font-semibold text-right w-24">
                        Obtained
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {sec.items.map((item) => (
                      <tr key={item.id}>
                        <td className="border border-[var(--border)] px-3 py-1.5">
                          <div>{item.label}</div>
                          {report.itemNotes[item.id] ? (
                            <div className="text-xs text-[var(--muted)] mt-0.5">
                              Note: {report.itemNotes[item.id]}
                            </div>
                          ) : null}
                        </td>
                        <td className="border border-[var(--border)] px-3 py-1.5 text-right tabular-nums">
                          {item.maxMarks}
                        </td>
                        <td className="border border-[var(--border)] px-3 py-1.5 text-right font-semibold tabular-nums">
                          {report.scores[item.id] ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>

          {report.appeals.length > 0 ? (
            <div className="rounded-xl border border-[var(--border)] p-4 space-y-2 print-avoid-break">
              <h2 className="text-sm font-bold">Appeals, Reclamations &amp; Post-Appeal Procedure Concerns</h2>
              <ul className="space-y-1.5 text-xs sm:text-sm">
                {report.appeals.map((a) => (
                  <li key={a.id} className="border-b border-[var(--border)] last:border-b-0 pb-1.5 last:pb-0">
                    <span className="font-semibold">
                      [{a.status}] ({a.adjustment >= 0 ? `+${a.adjustment}` : a.adjustment} marks)
                    </span>{' '}
                    {a.reason}
                    {a.concerns.length > 0 ? (
                      <span className="block text-xs text-[var(--muted)]">
                        Procedure Concerns: {a.concerns.join(', ')}
                      </span>
                    ) : null}
                    {a.concernNotes ? (
                      <span className="block text-xs text-[var(--muted)]">{a.concernNotes}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-xl border border-[var(--border)] p-4 space-y-2 text-sm print-avoid-break">
            <h2 className="font-bold">General Comments &amp; Signatures</h2>
            <p>
              <strong>Strengths:</strong> {report.metadata.strengths || '—'}
            </p>
            <p>
              <strong>Area for improvements:</strong> {report.metadata.areasForImprovement || '—'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[var(--muted)]">
              <div>Examiner 1: {report.metadata.examiner1Name || report.examinerName}</div>
              <div>Examiner 2: {report.metadata.examiner2Name || '—'}</div>
              <div>Student: {report.metadata.studentSignatureName || report.metadata.studentName || '—'}</div>
              <div>Exported: {new Date(report.exportedAt).toLocaleString()}</div>
            </div>
          </div>
        </article>
      </div>
    </div>
  );
}

interface BatchPrintSummaryProps {
  students: StudentEvaluation[];
  examinerName: string;
  onClose: () => void;
}

export function BatchPrintSummary({ students, examinerName, onClose }: BatchPrintSummaryProps) {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] py-6 px-4">
      <div className="mx-auto max-w-5xl space-y-5">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-alt)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Evaluation Workspace</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 min-h-[40px] rounded-xl bg-[var(--primary)] text-white px-4 py-2 text-sm font-semibold hover:bg-[var(--primary-dark)] cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Print Batch Summary / Save PDF</span>
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
          <header className="border-b border-[var(--border)] pb-4">
            <p className="text-xs font-semibold text-[var(--primary)]">
              University of Rwanda · CMHS · Department of Midwifery
            </p>
            <h1 className="text-xl font-bold mt-1">
              Clinical Evaluation Batch Summary (Version 2023)
            </h1>
            <p className="text-xs text-[var(--muted)] mt-1">
              {examinerName ? `Examiner: ${examinerName} · ` : ''}
              Students in batch: {students.length} · Generated: {new Date().toLocaleString()}
            </p>
          </header>

          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="bg-[var(--surface-alt)] text-left">
                  <th className="border border-[var(--border)] px-3 py-2">#</th>
                  <th className="border border-[var(--border)] px-3 py-2">Student Name</th>
                  <th className="border border-[var(--border)] px-3 py-2">Reg. Number</th>
                  <th className="border border-[var(--border)] px-3 py-2">Setting &amp; Type</th>
                  <th className="border border-[var(--border)] px-3 py-2">Procedure (Sec. VI)</th>
                  <th className="border border-[var(--border)] px-3 py-2 text-right">Prep (35)</th>
                  <th className="border border-[var(--border)] px-3 py-2 text-right">Proc (40)</th>
                  <th className="border border-[var(--border)] px-3 py-2 text-right">Post (25)</th>
                  <th className="border border-[var(--border)] px-3 py-2 text-right">Final (100)</th>
                  <th className="border border-[var(--border)] px-3 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((stu, idx) => {
                  const totals = calculateEvaluationTotals(stu);
                  const proc = PROCEDURES_A_TO_L[stu.procedureCode];
                  return (
                    <tr key={stu.id}>
                      <td className="border border-[var(--border)] px-3 py-2 tabular-nums">{idx + 1}</td>
                      <td className="border border-[var(--border)] px-3 py-2 font-semibold">
                        <div>{stu.metadata.studentName || 'Unnamed Student'}</div>
                        {stu.metadata.program ? (
                          <div className="text-[11px] font-normal text-[var(--muted)]">
                            {stu.metadata.program}
                          </div>
                        ) : null}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2 tabular-nums">
                        {stu.metadata.registrationNumber || '—'}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2">
                        {stu.metadata.clinicalSettingType} ({stu.metadata.evaluationType})
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2">
                        {proc.code}. {proc.title}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2 text-right tabular-nums">
                        {totals.prepTotal}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2 text-right tabular-nums">
                        {totals.procedureTotal}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2 text-right tabular-nums">
                        {totals.postTotal}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2 text-right font-bold tabular-nums">
                        {totals.finalTotal}
                      </td>
                      <td className="border border-[var(--border)] px-3 py-2">
                        {stu.activated ? 'Activated' : 'Draft'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
