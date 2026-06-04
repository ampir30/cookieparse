import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseHeaders } from './parse.ts';
import type { CookieRecord } from './types.ts';

interface CliOptions {
  file: string;
  json: boolean;
}

const USAGE = 'usage: cookieparse <headers.txt> [--json]';

function expiryLabel(cookie: CookieRecord): string {
  if (cookie.expires) {
    return cookie.expires;
  }
  if (cookie.maxAge !== null) {
    return `max-age=${cookie.maxAge}`;
  }
  return '-';
}

function flagLabel(cookie: CookieRecord): string {
  const flags: string[] = [];
  if (cookie.secure) {
    flags.push('Secure');
  }
  if (cookie.httpOnly) {
    flags.push('HttpOnly');
  }
  if (cookie.sameSite) {
    flags.push(`SameSite=${cookie.sameSite}`);
  }
  for (const extension of cookie.extensions) {
    flags.push(extension);
  }
  return flags.length > 0 ? flags.join(',') : '-';
}

export function formatTable(cookies: CookieRecord[]): string {
  const headers = ['NAME', 'VALUE', 'DOMAIN', 'PATH', 'EXPIRES', 'FLAGS'];
  const rows = cookies.map((cookie) => [
    cookie.name,
    cookie.value,
    cookie.domain ?? '-',
    cookie.path ?? '-',
    expiryLabel(cookie),
    flagLabel(cookie),
  ]);
  const widths = headers.map((header, index) => {
    return Math.max(header.length, ...rows.map((row) => row[index].length));
  });
  const render = (row: string[]): string => {
    return row.map((cell, index) => cell.padEnd(widths[index])).join('  ').trimEnd();
  };
  const divider = widths.map((width) => '-'.repeat(width));
  return [render(headers), render(divider), ...rows.map(render)].join('\n');
}

export function parseArgs(argv: string[]): CliOptions | null {
  let file: string | null = null;
  let json = false;
  for (const arg of argv) {
    if (arg === '--json') {
      json = true;
    } else if (arg === '-h' || arg === '--help') {
      return null;
    } else if (arg.startsWith('-')) {
      return null;
    } else if (file === null) {
      file = arg;
    } else {
      return null;
    }
  }
  if (!file) {
    return null;
  }
  return { file, json };
}

export function main(argv: string[] = process.argv.slice(2)): number {
  const options = parseArgs(argv);
  if (!options) {
    console.error(USAGE);
    return 2;
  }
  try {
    const text = readFileSync(options.file, 'utf8');
    const result = parseHeaders(text);
    if (options.json) {
      console.log(JSON.stringify(result, null, 2));
    } else if (result.cookies.length === 0) {
      console.log('no cookies found');
    } else {
      console.log(formatTable(result.cookies));
    }
    for (const issue of result.issues) {
      console.error(`${basename(options.file)}:${issue.line}: ${issue.message}`);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`${basename(options.file)}: ${message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
