import {
  AlertTriangle,
  CheckCircle2,
  Inbox,
  LogOut,
  Mail,
  Paperclip,
  RefreshCw,
  Search,
  Send,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { calculateEvaluationTotals } from '../data/rubric2023';
import {
  createGmailDraft,
  fetchGmailProfile,
  getGmailMessageDetail,
  GmailAuthError,
  GmailMessageDetail,
  GmailMessageSummary,
  GmailProfile,
  listGmailMessages,
  sendGmailMessage,
  trashGmailMessage,
} from '../services/gmailApi';
import { StudentEvaluation } from '../types/evaluation';
import {
  buildPlainTextSummary,
  buildShareLink,
  buildStudentReportHtmlDocument,
} from '../utils/share';
import { GoogleSignInButton } from './GoogleSignInButton';

interface GmailPanelProps {
  activeStudent: StudentEvaluation;
  examinerName: string;
  accessToken: string | null;
  googleEmail: string | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  authError: string;
  onLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onAuthExpired: () => void;
}

type PendingGmailAction =
  | {
      kind: 'send' | 'draft';
      to: string;
      subject: string;
      bodyText: string;
      attachHtml: boolean;
      attachmentFilename?: string;
    }
  | {
      kind: 'trash';
      message: GmailMessageSummary;
    };

export function GmailPanel({
  activeStudent,
  examinerName,
  accessToken,
  googleEmail,
  needsAuth,
  isLoggingIn,
  authError,
  onLogin,
  onLogout,
  onAuthExpired,
}: GmailPanelProps) {
  const [tab, setTab] = useState<'compose' | 'messages'>('compose');
  const [profile, setProfile] = useState<GmailProfile | null>(null);

  // Compose state
  const studentDisplayName = activeStudent.metadata.studentName.trim() || 'Midwifery Student';
  const activeTotals = useMemo(() => calculateEvaluationTotals(activeStudent), [activeStudent]);
  const defaultSubject = `UR Midwifery Evaluation Report — ${studentDisplayName} (${activeTotals.finalTotal}/100)`;

  const [recipientEmail, setRecipientEmail] = useState('');
  const [subject, setSubject] = useState(defaultSubject);
  const [includeShareLink, setIncludeShareLink] = useState(true);
  const [attachHtmlReport, setAttachHtmlReport] = useState(true);
  const [customBody, setCustomBody] = useState('');
  const [bodyDirty, setBodyDirty] = useState(false);

  // Messages state
  const [labelFilter, setLabelFilter] = useState<'ALL' | 'INBOX' | 'SENT'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<GmailMessageSummary[]>([]);
  const [selectedMessage, setSelectedMessage] = useState<GmailMessageDetail | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Action feedback & mandatory confirmation modal
  const [busyAction, setBusyAction] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingGmailAction | null>(null);

  const generatedBody = useMemo(() => {
    const summary = buildPlainTextSummary(activeStudent, examinerName);
    if (!includeShareLink) return summary;
    const shareLink = buildShareLink(activeStudent, examinerName);
    return `${summary}\n\nOffline Read-Only Report Link:\n${shareLink}`;
  }, [activeStudent, examinerName, includeShareLink]);

  useEffect(() => {
    setSubject(defaultSubject);
    if (!bodyDirty) {
      setCustomBody(generatedBody);
    }
  }, [defaultSubject, generatedBody, bodyDirty]);

  useEffect(() => {
    setBodyDirty(false);
    setCustomBody(generatedBody);
  }, [activeStudent.id]);

  const handleApiError = useCallback(
    (err: unknown) => {
      if (err instanceof GmailAuthError) {
        setErrorMessage(err.message);
        onAuthExpired();
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unable to reach Gmail right now.';
      setErrorMessage(msg);
    },
    [onAuthExpired]
  );

  // Load Gmail profile on connect
  useEffect(() => {
    if (!accessToken || needsAuth) {
      setProfile(null);
      return;
    }
    let cancelled = false;
    fetchGmailProfile(accessToken)
      .then((data) => {
        if (!cancelled) setProfile(data);
      })
      .catch((err) => {
        if (!cancelled) handleApiError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [accessToken, needsAuth, handleApiError]);

  const loadMessages = useCallback(async () => {
    if (!accessToken || needsAuth) return;
    setLoadingMessages(true);
    setErrorMessage('');
    try {
      const items = await listGmailMessages(accessToken, {
        query: searchQuery,
        labelId: labelFilter,
        maxResults: 12,
      });
      setMessages(items);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingMessages(false);
    }
  }, [accessToken, needsAuth, searchQuery, labelFilter, handleApiError]);

  useEffect(() => {
    if (tab === 'messages' && accessToken && !needsAuth) {
      void loadMessages();
    }
  }, [tab, accessToken, needsAuth, labelFilter, loadMessages]);

  async function handleSelectMessage(msg: GmailMessageSummary) {
    if (!accessToken) return;
    setLoadingDetail(true);
    setErrorMessage('');
    try {
      const detail = await getGmailMessageDetail(accessToken, msg.id);
      setSelectedMessage(detail);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoadingDetail(false);
    }
  }

  function requestComposeAction(kind: 'send' | 'draft') {
    setErrorMessage('');
    setStatusMessage('');
    const trimmedTo = recipientEmail.trim();
    if (kind === 'send' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedTo)) {
      setErrorMessage('Please enter a valid recipient email address before sending.');
      return;
    }
    if (kind === 'draft' && trimmedTo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedTo)) {
      setErrorMessage('Recipient email address format is invalid.');
      return;
    }
    if (!subject.trim()) {
      setErrorMessage('Please enter an email subject.');
      return;
    }

    const doc = attachHtmlReport
      ? buildStudentReportHtmlDocument(activeStudent, examinerName)
      : undefined;

    setPendingAction({
      kind,
      to: trimmedTo,
      subject: subject.trim(),
      bodyText: customBody,
      attachHtml: attachHtmlReport,
      attachmentFilename: doc?.filename,
    });
  }

  async function executeConfirmedAction() {
    if (!pendingAction || !accessToken) return;
    setBusyAction(true);
    setErrorMessage('');
    setStatusMessage('');

    try {
      if (pendingAction.kind === 'send' || pendingAction.kind === 'draft') {
        const attachment = pendingAction.attachHtml
          ? (() => {
              const doc = buildStudentReportHtmlDocument(activeStudent, examinerName);
              return {
                filename: doc.filename,
                mimeType: 'text/html',
                content: doc.html,
              };
            })()
          : undefined;

        if (pendingAction.kind === 'send') {
          await sendGmailMessage(accessToken, {
            to: pendingAction.to,
            subject: pendingAction.subject,
            bodyText: pendingAction.bodyText,
            attachment,
          });
          setStatusMessage(`Evaluation report sent via Gmail to ${pendingAction.to}.`);
        } else {
          await createGmailDraft(accessToken, {
            to: pendingAction.to,
            subject: pendingAction.subject,
            bodyText: pendingAction.bodyText,
            attachment,
          });
          setStatusMessage('Evaluation report saved as a Gmail draft.');
        }
      } else if (pendingAction.kind === 'trash') {
        await trashGmailMessage(accessToken, pendingAction.message.id);
        setMessages((prev) => prev.filter((m) => m.id !== pendingAction.message.id));
        if (selectedMessage?.id === pendingAction.message.id) {
          setSelectedMessage(null);
        }
        setStatusMessage(`Moved "${pendingAction.message.subject}" to Gmail Trash.`);
      }
      setPendingAction(null);
    } catch (err) {
      setPendingAction(null);
      handleApiError(err);
    } finally {
      setBusyAction(false);
    }
  }

  const connectedAddress = profile?.emailAddress || googleEmail;

  return (
    <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold">Gmail — Send Evaluation Report &amp; Inbox</h3>
            <p className="text-xs text-[var(--muted)]">
              Email the student&apos;s 100-mark report directly or check clinical evaluation messages via Gmail.
            </p>
          </div>
        </div>

        {accessToken && !needsAuth ? (
          <div className="flex flex-wrap items-center gap-2">
            {connectedAddress ? (
              <span className="rounded-lg border border-[var(--border)] bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-medium">
                {connectedAddress}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-1.5 min-h-[36px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-3 py-1 text-xs font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect Google</span>
            </button>
          </div>
        ) : null}
      </div>

      {authError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200"
        >
          {authError}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3.5 py-2.5 text-xs text-rose-900 dark:text-rose-200"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs font-medium text-emerald-900 dark:text-emerald-200"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {!accessToken || needsAuth ? (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)]/60 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1 text-xs sm:text-sm text-[var(--muted)]">
            <p className="font-semibold text-[var(--text)]">Connect your Google account to use Gmail</p>
            <p>
              Sign in with Google to send reports or view evaluation emails. Offline grading and .html downloads always work without signing in.
            </p>
          </div>
          <div className="shrink-0">
            <GoogleSignInButton
              onClick={() => void onLogin()}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Signing in...' : 'Sign in with Google'}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Sub-tabs */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTab('compose')}
              className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                tab === 'compose'
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                  : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              <span>Compose &amp; Send Report</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('messages')}
              className={`inline-flex items-center gap-1.5 min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold border cursor-pointer ${
                tab === 'messages'
                  ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                  : 'border-[var(--border)] bg-[var(--surface-alt)] text-[var(--text)]'
              }`}
            >
              <Inbox className="w-3.5 h-3.5" />
              <span>Gmail Messages</span>
            </button>
          </div>

          {/* COMPOSE TAB */}
          {tab === 'compose' ? (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="gmail-to" className="block text-xs font-medium mb-1">
                    Recipient Email (Student / Coordinator / Supervisor)
                  </label>
                  <input
                    id="gmail-to"
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    placeholder="student@ur.ac.rw or supervisor@hospital.rw"
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="gmail-subject" className="block text-xs font-medium mb-1">
                    Subject
                  </label>
                  <input
                    id="gmail-subject"
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={attachHtmlReport}
                    onChange={(e) => setAttachHtmlReport(e.target.checked)}
                    className="rounded border-[var(--border)]"
                  />
                  <Paperclip className="w-3.5 h-3.5 text-[var(--primary)]" />
                  <span>Attach offline Student Report (.html)</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeShareLink}
                    onChange={(e) => {
                      setIncludeShareLink(e.target.checked);
                      setBodyDirty(false);
                    }}
                    className="rounded border-[var(--border)]"
                  />
                  <span>Include #lape= read-only report link in message</span>
                </label>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="gmail-body" className="text-xs font-medium">
                    Email Body
                  </label>
                  {bodyDirty ? (
                    <button
                      type="button"
                      onClick={() => {
                        setBodyDirty(false);
                        setCustomBody(generatedBody);
                      }}
                      className="text-xs text-[var(--primary)] hover:underline cursor-pointer"
                    >
                      Reset to latest evaluation summary
                    </button>
                  ) : null}
                </div>
                <textarea
                  id="gmail-body"
                  rows={7}
                  value={customBody}
                  onChange={(e) => {
                    setBodyDirty(true);
                    setCustomBody(e.target.value);
                  }}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2 text-xs font-mono leading-relaxed"
                />
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => requestComposeAction('send')}
                  className="inline-flex items-center gap-2 min-h-[42px] rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-dark)] text-white px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Evaluation via Gmail</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => requestComposeAction('draft')}
                  className="inline-flex items-center gap-2 min-h-[42px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-4 py-2 text-sm font-medium cursor-pointer disabled:opacity-60"
                >
                  <span>Save as Draft</span>
                </button>
              </div>
            </div>
          ) : null}

          {/* MESSAGES TAB */}
          {tab === 'messages' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-1">
                  {(['ALL', 'INBOX', 'SENT'] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setLabelFilter(lbl)}
                      className={`min-h-[32px] rounded-lg px-2.5 text-xs font-semibold cursor-pointer ${
                        labelFilter === lbl
                          ? 'bg-[var(--surface)] text-[var(--primary)] shadow-xs'
                          : 'text-[var(--muted)]'
                      }`}
                    >
                      {lbl === 'ALL' ? 'All Mail' : lbl === 'INBOX' ? 'Inbox' : 'Sent'}
                    </button>
                  ))}
                </div>

                <div className="flex-1 min-w-[200px] flex gap-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void loadMessages();
                      }
                    }}
                    placeholder="Search Gmail (e.g., student name or Midwifery)"
                    className="flex-1 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void loadMessages()}
                    disabled={loadingMessages}
                    className="inline-flex items-center gap-1.5 min-h-[38px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-3 py-1.5 text-xs font-medium cursor-pointer"
                  >
                    {loadingMessages ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Search</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] divide-y divide-[var(--border)] max-h-80 overflow-y-auto">
                  {loadingMessages && messages.length === 0 ? (
                    <div className="p-4 text-xs text-[var(--muted)]">Loading Gmail messages...</div>
                  ) : messages.length === 0 ? (
                    <div className="p-4 text-xs text-[var(--muted)]">
                      No messages matched. Try clearing the search filter or refreshing.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const active = selectedMessage?.id === msg.id;
                      return (
                        <button
                          key={msg.id}
                          type="button"
                          onClick={() => void handleSelectMessage(msg)}
                          className={`w-full text-left p-3 transition-colors cursor-pointer ${
                            active ? 'bg-[var(--primary)]/10' : 'hover:bg-[var(--surface-alt)]'
                          }`}
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-bold truncate">{msg.subject}</span>
                            <span className="text-[11px] text-[var(--muted)] shrink-0">
                              {msg.date ? new Date(msg.date).toLocaleDateString() : ''}
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--primary)] truncate mt-0.5">
                            {msg.from}
                          </div>
                          <p className="text-xs text-[var(--muted)] line-clamp-2 mt-1">
                            {msg.snippet}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 max-h-80 overflow-y-auto">
                  {loadingDetail ? (
                    <div className="text-xs text-[var(--muted)]">Loading message content...</div>
                  ) : selectedMessage ? (
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--border)]">
                        <div className="min-w-0">
                          <h4 className="text-sm font-bold break-words">{selectedMessage.subject}</h4>
                          <p className="text-xs text-[var(--muted)] mt-0.5 break-all">
                            From: {selectedMessage.from}
                          </p>
                          {selectedMessage.to ? (
                            <p className="text-xs text-[var(--muted)] break-all">
                              To: {selectedMessage.to}
                            </p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({ kind: 'trash', message: selectedMessage })
                          }
                          title="Move message to Gmail Trash"
                          className="inline-flex items-center gap-1 min-h-[32px] rounded-lg border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 px-2.5 py-1 text-xs font-medium shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Trash</span>
                        </button>
                      </div>
                      <pre className="whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-[var(--text)]">
                        {selectedMessage.bodyText || '(Empty message body)'}
                      </pre>
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--muted)]">
                      Select an email on the left to read its contents.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* MANDATORY CONFIRMATION DIALOG BEFORE MUTATING/SENDING GMAIL DATA */}
      {pendingAction ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gmail-confirm-title"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h4 id="gmail-confirm-title" className="text-base font-bold">
                  {pendingAction.kind === 'send'
                    ? 'Confirm Sending Evaluation via Gmail'
                    : pendingAction.kind === 'draft'
                    ? 'Save Evaluation as Gmail Draft?'
                    : 'Move Email to Gmail Trash?'}
                </h4>
                <p className="text-xs text-[var(--muted)] mt-1">
                  {pendingAction.kind === 'send'
                    ? 'This will send an email from your connected Gmail account.'
                    : pendingAction.kind === 'draft'
                    ? 'This will create a new draft in your connected Gmail account.'
                    : 'This will move the selected email to your Gmail Trash.'}
                </p>
              </div>
            </div>

            {pendingAction.kind === 'trash' ? (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 text-xs space-y-1">
                <div>
                  <strong>Subject:</strong> {pendingAction.message.subject}
                </div>
                <div>
                  <strong>From:</strong> {pendingAction.message.from}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-alt)] p-3 text-xs space-y-1">
                <div>
                  <strong>To:</strong> {pendingAction.to || '(Draft without recipient)'}
                </div>
                <div>
                  <strong>Subject:</strong> {pendingAction.subject}
                </div>
                <div>
                  <strong>Student:</strong> {studentDisplayName} ({activeTotals.finalTotal} / 100)
                </div>
                <div>
                  <strong>Attachment:</strong> {pendingAction.attachmentFilename || 'None'}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={busyAction}
                onClick={() => setPendingAction(null)}
                className="min-h-[40px] rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-alt)] px-4 py-2 text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyAction}
                onClick={() => void executeConfirmedAction()}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold text-white cursor-pointer disabled:opacity-60 ${
                  pendingAction.kind === 'trash'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[var(--primary)] hover:bg-[var(--primary-dark)]'
                }`}
              >
                {busyAction
                  ? 'Processing...'
                  : pendingAction.kind === 'send'
                  ? 'Confirm & Send Email'
                  : pendingAction.kind === 'draft'
                  ? 'Confirm Save Draft'
                  : 'Confirm Move to Trash'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
