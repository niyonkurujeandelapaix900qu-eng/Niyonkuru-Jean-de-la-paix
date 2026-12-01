const GMAIL_API_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';

export class GmailAuthError extends Error {
  constructor(message = 'Your Gmail session expired. Please sign in with Google again.') {
    super(message);
    this.name = 'GmailAuthError';
  }
}

export interface GmailProfile {
  emailAddress: string;
  messagesTotal?: number;
  threadsTotal?: number;
}

export interface GmailMessageSummary {
  id: string;
  threadId: string;
  subject: string;
  from: string;
  to: string;
  date: string;
  snippet: string;
  labelIds: string[];
}

export interface GmailMessageDetail extends GmailMessageSummary {
  bodyText: string;
}

export interface GmailAttachment {
  filename: string;
  mimeType: string;
  content: string;
}

export interface ComposeEmailPayload {
  to: string;
  subject: string;
  bodyText: string;
  attachment?: GmailAttachment;
}

interface GmailHeader {
  name: string;
  value: string;
}

interface GmailPayloadPart {
  mimeType?: string;
  headers?: GmailHeader[];
  body?: { data?: string };
  parts?: GmailPayloadPart[];
}

function encodeBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decodeBase64Url(encoded: string): string {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((encoded.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return '';
  }
}

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function encodeMimeBase64Lines(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const b64 = btoa(binary);
  return b64.match(/.{1,76}/g)?.join('\r\n') ?? b64;
}

function buildRawMimeMessage(payload: ComposeEmailPayload): string {
  const to = sanitizeHeaderValue(payload.to);
  const subject = sanitizeHeaderValue(payload.subject);

  if (!payload.attachment) {
    const mime = [
      `To: ${to}`,
      `Subject: ${subject}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: base64',
      '',
      encodeMimeBase64Lines(payload.bodyText),
    ].join('\r\n');
    return encodeBase64Url(mime);
  }

  const boundary = `lape_boundary_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  const safeFilename = sanitizeHeaderValue(payload.attachment.filename).replace(/"/g, '');
  const mime = [
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/mixed; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimeBase64Lines(payload.bodyText),
    '',
    `--${boundary}`,
    `Content-Type: ${payload.attachment.mimeType}; charset="UTF-8"; name="${safeFilename}"`,
    `Content-Disposition: attachment; filename="${safeFilename}"`,
    'Content-Transfer-Encoding: base64',
    '',
    encodeMimeBase64Lines(payload.attachment.content),
    `--${boundary}--`,
  ].join('\r\n');

  return encodeBase64Url(mime);
}

async function gmailFetch<T>(accessToken: string, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${GMAIL_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {}),
    },
  });

  if (res.status === 401) {
    throw new GmailAuthError();
  }
  if (!res.ok) {
    let message = `Gmail request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // Ignore parse failure
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

function getHeader(headers: GmailHeader[] | undefined, name: string): string {
  if (!headers) return '';
  const target = name.toLowerCase();
  return headers.find((h) => h.name.toLowerCase() === target)?.value ?? '';
}

function htmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim();
}

function extractBodyText(part?: GmailPayloadPart): string {
  if (!part) return '';
  if (part.mimeType === 'text/plain' && part.body?.data) {
    return decodeBase64Url(part.body.data);
  }
  if (part.parts && part.parts.length > 0) {
    for (const child of part.parts) {
      if (child.mimeType === 'text/plain' && child.body?.data) {
        return decodeBase64Url(child.body.data);
      }
    }
    for (const child of part.parts) {
      const nested = extractBodyText(child);
      if (nested) return nested;
    }
  }
  if (part.mimeType === 'text/html' && part.body?.data) {
    return htmlToPlainText(decodeBase64Url(part.body.data));
  }
  if (part.body?.data) {
    return decodeBase64Url(part.body.data);
  }
  return '';
}

export async function fetchGmailProfile(accessToken: string): Promise<GmailProfile> {
  return gmailFetch<GmailProfile>(accessToken, '/profile');
}

export async function listGmailMessages(
  accessToken: string,
  options?: { query?: string; labelId?: 'INBOX' | 'SENT' | 'ALL'; maxResults?: number }
): Promise<GmailMessageSummary[]> {
  const params = new URLSearchParams();
  params.set('maxResults', String(options?.maxResults ?? 10));
  if (options?.query?.trim()) {
    params.set('q', options.query.trim());
  }
  if (options?.labelId && options.labelId !== 'ALL') {
    params.set('labelIds', options.labelId);
  }

  const listData = await gmailFetch<{ messages?: { id: string; threadId: string }[] }>(
    accessToken,
    `/messages?${params.toString()}`
  );
  const refs = listData.messages ?? [];
  if (refs.length === 0) return [];

  const details = await Promise.all(
    refs.map((ref) =>
      gmailFetch<{
        id: string;
        threadId: string;
        snippet?: string;
        labelIds?: string[];
        payload?: GmailPayloadPart;
      }>(
        accessToken,
        `/messages/${encodeURIComponent(ref.id)}?format=metadata&metadataHeaders=Subject&metadataHeaders=From&metadataHeaders=To&metadataHeaders=Date`
      )
    )
  );

  return details.map((msg) => ({
    id: msg.id,
    threadId: msg.threadId,
    subject: getHeader(msg.payload?.headers, 'Subject') || '(No subject)',
    from: getHeader(msg.payload?.headers, 'From') || 'Unknown sender',
    to: getHeader(msg.payload?.headers, 'To'),
    date: getHeader(msg.payload?.headers, 'Date'),
    snippet: msg.snippet ?? '',
    labelIds: msg.labelIds ?? [],
  }));
}

export async function getGmailMessageDetail(
  accessToken: string,
  messageId: string
): Promise<GmailMessageDetail> {
  const msg = await gmailFetch<{
    id: string;
    threadId: string;
    snippet?: string;
    labelIds?: string[];
    payload?: GmailPayloadPart;
  }>(accessToken, `/messages/${encodeURIComponent(messageId)}?format=full`);

  return {
    id: msg.id,
    threadId: msg.threadId,
    subject: getHeader(msg.payload?.headers, 'Subject') || '(No subject)',
    from: getHeader(msg.payload?.headers, 'From') || 'Unknown sender',
    to: getHeader(msg.payload?.headers, 'To'),
    date: getHeader(msg.payload?.headers, 'Date'),
    snippet: msg.snippet ?? '',
    labelIds: msg.labelIds ?? [],
    bodyText: extractBodyText(msg.payload) || msg.snippet || '',
  };
}

export async function sendGmailMessage(
  accessToken: string,
  payload: ComposeEmailPayload
): Promise<{ id: string; threadId: string }> {
  const raw = buildRawMimeMessage(payload);
  return gmailFetch<{ id: string; threadId: string }>(accessToken, '/messages/send', {
    method: 'POST',
    body: JSON.stringify({ raw }),
  });
}

export async function createGmailDraft(
  accessToken: string,
  payload: ComposeEmailPayload
): Promise<{ id: string }> {
  const raw = buildRawMimeMessage(payload);
  return gmailFetch<{ id: string }>(accessToken, '/drafts', {
    method: 'POST',
    body: JSON.stringify({ message: { raw } }),
  });
}

export async function trashGmailMessage(accessToken: string, messageId: string): Promise<void> {
  await gmailFetch(accessToken, `/messages/${encodeURIComponent(messageId)}/trash`, {
    method: 'POST',
  });
}
