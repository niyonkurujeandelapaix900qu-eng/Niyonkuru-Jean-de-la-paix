import {
  calculateEvaluationTotals,
  POST_PROCEDURE_SECTIONS,
  PREP_AND_CASE_SECTIONS,
  PROCEDURE_CODES,
  PROCEDURES_A_TO_L,
  sumProcedureMarks,
  sumSectionMarks,
} from '../data/rubric2023';
import { SharedStudentReport, StudentEvaluation } from '../types/evaluation';

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(encoded: string): string {
  const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildSharedReportPayload(
  student: StudentEvaluation,
  examinerName: string
): SharedStudentReport {
  const proc = PROCEDURES_A_TO_L[student.procedureCode];
  const totals = calculateEvaluationTotals(student);
  return {
    toolVersion: '2023',
    exportedAt: new Date().toISOString(),
    examinerName: examinerName || student.metadata.examiner1Name || 'Examiner',
    procedureCode: student.procedureCode,
    procedureTitle: proc.title,
    metadata: student.metadata,
    scores: student.scores,
    itemNotes: student.itemNotes,
    baseTotal: totals.baseTotal,
    appealAdjustment: totals.appealAdjustment,
    finalTotal: totals.finalTotal,
    activated: student.activated,
    activatedAt: student.activatedAt,
    appeals: student.appeals,
  };
}

export function buildShareLink(student: StudentEvaluation, examinerName: string): string {
  const payload = buildSharedReportPayload(student, examinerName);
  const encoded = toBase64Url(JSON.stringify(payload));
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#lape=${encoded}`;
}

export function parseShareHash(hash: string): SharedStudentReport | null {
  if (!hash || !hash.startsWith('#lape=')) {
    return null;
  }
  try {
    const raw = fromBase64Url(hash.slice(6));
    const parsed = JSON.parse(raw) as Partial<SharedStudentReport>;
    if (
      !parsed ||
      parsed.toolVersion !== '2023' ||
      !parsed.procedureCode ||
      !PROCEDURE_CODES.includes(parsed.procedureCode) ||
      !parsed.metadata ||
      typeof parsed.metadata.studentName !== 'string' ||
      typeof parsed.finalTotal !== 'number'
    ) {
      return null;
    }
    return {
      toolVersion: '2023',
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      examinerName: typeof parsed.examinerName === 'string' ? parsed.examinerName : 'Examiner',
      procedureCode: parsed.procedureCode,
      procedureTitle: PROCEDURES_A_TO_L[parsed.procedureCode].title,
      metadata: parsed.metadata,
      scores: parsed.scores && typeof parsed.scores === 'object' ? parsed.scores : {},
      itemNotes: parsed.itemNotes && typeof parsed.itemNotes === 'object' ? parsed.itemNotes : {},
      baseTotal: typeof parsed.baseTotal === 'number' ? parsed.baseTotal : 0,
      appealAdjustment: typeof parsed.appealAdjustment === 'number' ? parsed.appealAdjustment : 0,
      finalTotal: parsed.finalTotal,
      activated: Boolean(parsed.activated),
      activatedAt: typeof parsed.activatedAt === 'string' ? parsed.activatedAt : null,
      appeals: Array.isArray(parsed.appeals) ? parsed.appeals : [],
    };
  } catch {
    return null;
  }
}

export function buildPlainTextSummary(student: StudentEvaluation, examinerName: string): string {
  const totals = calculateEvaluationTotals(student);
  const proc = PROCEDURES_A_TO_L[student.procedureCode];
  const lines: string[] = [
    'UNIVERSITY OF RWANDA — CMHS — DEPARTMENT OF MIDWIFERY',
    'MIDWIFERY CLINICAL EVALUATION TOOL (VERSION 2023) — STUDENT REPORT',
    '------------------------------------------------------------------------',
    `Student Name: ${student.metadata.studentName || 'N/A'}`,
    `Registration No.: ${student.metadata.registrationNumber || 'N/A'}`,
    ...(student.metadata.program ? [`Program: ${student.metadata.program}`] : []),
    `Clinical Setting: ${student.metadata.clinicalSettingType}${student.metadata.clinicalSettingName ? ` (${student.metadata.clinicalSettingName})` : ''}`,
    `Evaluation Type: ${student.metadata.evaluationType}`,
    `Date: ${student.metadata.evaluationDate || 'N/A'} | Duration: ${student.metadata.durationMinutes} min`,
    `Procedure (Section VI): ${proc.code}. ${proc.title}`,
    `Status: ${student.activated ? `Activated / Finalized (${student.activatedAt ? new Date(student.activatedAt).toLocaleString() : ''})` : 'In Progress'}`,
    '',
    'SECTION BREAKDOWN:',
  ];

  for (const sec of PREP_AND_CASE_SECTIONS) {
    lines.push(`- ${sec.roman}. ${sec.title}: ${sumSectionMarks(sec, student.scores)} / ${sec.fullMarks}`);
  }
  lines.push(`- VI. PROCEDURE ${proc.code} (${proc.title}): ${sumProcedureMarks(proc.code, student.scores)} / 40`);
  for (const sec of POST_PROCEDURE_SECTIONS) {
    lines.push(`- ${sec.roman}. ${sec.title}: ${sumSectionMarks(sec, student.scores)} / ${sec.fullMarks}`);
  }

  lines.push('');
  lines.push(`Base Score: ${totals.baseTotal} / 100`);
  if (totals.appealAdjustment !== 0) {
    lines.push(`Appeal / Reclamation Adjustment: ${totals.appealAdjustment > 0 ? `+${totals.appealAdjustment}` : totals.appealAdjustment}`);
  }
  lines.push(`FINAL MARKS OBTAINED: ${totals.finalTotal} / 100`);

  if (student.metadata.strengths.trim()) {
    lines.push('', `Strengths: ${student.metadata.strengths.trim()}`);
  }
  if (student.metadata.areasForImprovement.trim()) {
    lines.push(`Areas for Improvement: ${student.metadata.areasForImprovement.trim()}`);
  }
  if (student.appeals.length > 0) {
    lines.push('', 'Appeals & Post-Appeal Procedure Concerns:');
    for (const appeal of student.appeals) {
      lines.push(
        `- [${appeal.status}] (${appeal.adjustment >= 0 ? `+${appeal.adjustment}` : appeal.adjustment}) ${appeal.reason}` +
          (appeal.concerns.length > 0 ? ` | Concerns: ${appeal.concerns.join(', ')}` : '')
      );
    }
  }
  lines.push('', `Examiner: ${examinerName || student.metadata.examiner1Name || 'N/A'}`);
  return lines.join('\n');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStudentReportHtmlDocument(
  student: StudentEvaluation,
  examinerName: string
): { filename: string; html: string } {
  const report = buildSharedReportPayload(student, examinerName);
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

  const sectionsHtml = allSections
    .map((sec) => {
      const rows = sec.items
        .map((item) => {
          const score = report.scores[item.id] ?? 0;
          const note = report.itemNotes[item.id] ? `<div class="note">Note: ${escapeHtml(report.itemNotes[item.id])}</div>` : '';
          return `<tr><td>${escapeHtml(item.label)}${note}</td><td class="num">${item.maxMarks}</td><td class="num"><strong>${score}</strong></td></tr>`;
        })
        .join('');
      return `
        <h2>${escapeHtml(sec.heading)} <span>(${sec.obtained} / ${sec.fullMarks})</span></h2>
        <table>
          <thead><tr><th>Aspect of Evaluation</th><th class="num">Full Marks</th><th class="num">Obtained</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      `;
    })
    .join('');

  const appealsHtml =
    report.appeals.length > 0
      ? `<h2>Appeals, Reclamations &amp; Procedure Concerns</h2>
         <ul>${report.appeals
           .map(
             (a) =>
               `<li><strong>${escapeHtml(a.status)}</strong> (${a.adjustment >= 0 ? '+' : ''}${a.adjustment} marks): ${escapeHtml(
                 a.reason
               )}${
                 a.concerns.length > 0
                   ? ` — <em>Concerns: ${escapeHtml(a.concerns.join(', '))}</em>`
                   : ''
               }${a.concernNotes ? ` — ${escapeHtml(a.concernNotes)}` : ''}</li>`
           )
           .join('')}</ul>`
      : '';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Student Report — ${escapeHtml(report.metadata.studentName || 'Midwifery Student')}</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #14212b; background: #f7fafb; margin: 0; padding: 24px; line-height: 1.5; }
  .sheet { max-width: 900px; margin: 0 auto; background: #fff; border: 1px solid #d5e1e7; border-radius: 12px; padding: 28px; }
  h1 { font-size: 1.35rem; margin: 0 0 4px; color: #0a3f4c; }
  .sub { color: #4a5b68; margin: 0 0 16px; font-size: 0.92rem; }
  .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px 18px; background: #f4f8fa; border: 1px solid #d5e1e7; border-radius: 8px; padding: 14px; margin-bottom: 20px; font-size: 0.9rem; }
  .total-box { display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; background: #0f5c6e; color: #fff; border-radius: 8px; margin-bottom: 22px; font-size: 1.05rem; font-weight: 700; }
  h2 { font-size: 1rem; margin: 22px 0 8px; display: flex; justify-content: space-between; border-bottom: 2px solid #d5e1e7; padding-bottom: 4px; color: #0a3f4c; }
  table { width: 100%; border-collapse: collapse; font-size: 0.88rem; margin-bottom: 12px; }
  th, td { border: 1px solid #d5e1e7; padding: 7px 10px; text-align: left; vertical-align: top; }
  th { background: #ebf2f5; }
  .num { width: 90px; text-align: right; font-variant-numeric: tabular-nums; }
  .note { margin-top: 4px; color: #4a5b68; font-size: 0.82rem; }
  .comments { border: 1px solid #d5e1e7; border-radius: 8px; padding: 14px; margin-top: 20px; }
  @media print { body { background: #fff; padding: 0; } .sheet { border: none; padding: 0; } }
</style>
</head>
<body>
<div class="sheet">
  <h1>University of Rwanda — CMHS — Department of Midwifery</h1>
  <p class="sub">Midwifery Clinical Evaluation Tool (Version 2023) — Offline Student Report</p>
  <div class="meta">
    <div><strong>Student Name:</strong> ${escapeHtml(report.metadata.studentName || '—')}</div>
    <div><strong>Registration No.:</strong> ${escapeHtml(report.metadata.registrationNumber || '—')}</div>
    ${report.metadata.program ? `<div><strong>Program:</strong> ${escapeHtml(report.metadata.program)}</div>` : ''}
    <div><strong>Clinical Setting:</strong> ${escapeHtml(report.metadata.clinicalSettingType)}${report.metadata.clinicalSettingName ? ` (${escapeHtml(report.metadata.clinicalSettingName)})` : ''}</div>
    <div><strong>Academic Year / Level:</strong> ${escapeHtml(report.metadata.academicYear || '—')} / ${escapeHtml(report.metadata.levelOfStudy || '—')}</div>
    <div><strong>Evaluation Type:</strong> ${escapeHtml(report.metadata.evaluationType)}</div>
    <div><strong>Date &amp; Duration:</strong> ${escapeHtml(report.metadata.evaluationDate || '—')} (${report.metadata.durationMinutes} min)</div>
    <div><strong>Examiner:</strong> ${escapeHtml(report.examinerName)}</div>
    <div><strong>Status:</strong> ${report.activated ? 'Activated / Finalized' : 'Draft'}</div>
  </div>
  <div class="total-box">
    <span>Marks Obtained (Procedure ${escapeHtml(report.procedureCode)})</span>
    <span>${report.finalTotal} / 100</span>
  </div>
  ${sectionsHtml}
  ${appealsHtml}
  <div class="comments">
    <p><strong>Strengths:</strong> ${escapeHtml(report.metadata.strengths || '—')}</p>
    <p><strong>Areas for improvements:</strong> ${escapeHtml(report.metadata.areasForImprovement || '—')}</p>
    <p><strong>Examiners:</strong> ${escapeHtml(report.metadata.examiner1Name || report.examinerName)}${report.metadata.examiner2Name ? `, ${escapeHtml(report.metadata.examiner2Name)}` : ''}</p>
  </div>
</div>
</body>
</html>`;

  const safeSlug = (report.metadata.studentName || report.metadata.registrationNumber || 'student')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');

  return {
    filename: `Student_Report_${safeSlug || 'lape'}.html`,
    html,
  };
}

export function downloadStudentReportHtml(student: StudentEvaluation, examinerName: string): void {
  const { filename, html } = buildStudentReportHtmlDocument(student, examinerName);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
