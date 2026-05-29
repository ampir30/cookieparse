import type { CookieRecord, ParseIssue, ParseResult } from './types.ts';

interface ParseSuccess {
  ok: true;
  cookie: CookieRecord;
}

interface ParseFailure {
  ok: false;
  issue: ParseIssue;
}

type HeaderResult = ParseSuccess | ParseFailure;

function failure(line: number, message: string, input: string): ParseFailure {
  return { ok: false, issue: { line, message, input } };
}

function isToken(value: string): boolean {
  return /^[A-Za-z0-9!#$%&'*+.^_`|~-]+$/.test(value);
}

function unquote(value: string): string {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    return value.slice(1, -1);
  }
  return value;
}

function normalizeSameSite(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const lower = trimmed.toLowerCase();
  if (lower === 'strict') {
    return 'Strict';
  }
  if (lower === 'lax') {
    return 'Lax';
  }
  if (lower === 'none') {
    return 'None';
  }
  return trimmed;
}

export function parseCookieHeader(header: string, line: number): HeaderResult {
  const parts = header.split(';');
  const pair = parts.shift() ?? '';
  const equals = pair.indexOf('=');
  if (equals <= 0) {
    return failure(line, 'missing name=value pair', header);
  }

  const name = pair.slice(0, equals).trim();
  const value = pair.slice(equals + 1).trim();
  if (!isToken(name)) {
    return failure(line, 'invalid cookie name', header);
  }

  const cookie: CookieRecord = {
    name,
    value: unquote(value),
    domain: null,
    path: null,
    expires: null,
    expiresAt: null,
    maxAge: null,
    secure: false,
    httpOnly: false,
    sameSite: null,
    extensions: [],
  };

  for (const part of parts) {
    const item = part.trim();
    if (!item) {
      continue;
    }
    const attrEquals = item.indexOf('=');
    const key = (attrEquals === -1 ? item : item.slice(0, attrEquals)).trim().toLowerCase();
    const attrValue = attrEquals === -1 ? '' : item.slice(attrEquals + 1).trim();

    if (key === 'domain') {
      cookie.domain = attrValue || null;
    } else if (key === 'path') {
      cookie.path = attrValue || null;
    } else if (key === 'expires') {
      cookie.expires = attrValue || null;
      const parsed = attrValue ? Date.parse(attrValue) : NaN;
      cookie.expiresAt = Number.isNaN(parsed) ? null : parsed;
    } else if (key === 'max-age') {
      const seconds = Number(attrValue);
      if (attrValue !== '' && Number.isInteger(seconds)) {
        cookie.maxAge = seconds;
      } else {
        cookie.extensions.push(item);
      }
    } else if (key === 'secure') {
      cookie.secure = true;
    } else if (key === 'httponly') {
      cookie.httpOnly = true;
    } else if (key === 'samesite') {
      cookie.sameSite = normalizeSameSite(attrValue);
    } else {
      cookie.extensions.push(item);
    }
  }

  return { ok: true, cookie };
}

function stripHeaderPrefix(line: string): string {
  const prefix = 'set-cookie:';
  if (line.toLowerCase().startsWith(prefix)) {
    return line.slice(prefix.length).trim();
  }
  return line;
}

export function parseHeaders(text: string): ParseResult {
  const cookies: CookieRecord[] = [];
  const issues: ParseIssue[] = [];
  const lines = text.split(/\r?\n/);

  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) {
      return;
    }
    const header = stripHeaderPrefix(line);
    if (!header) {
      issues.push({ line: index + 1, message: 'empty header value', input: raw });
      return;
    }
    const result = parseCookieHeader(header, index + 1);
    if (result.ok) {
      cookies.push(result.cookie);
    } else {
      issues.push(result.issue);
    }
  });

  return { cookies, issues };
}
