export interface CookieRecord {
  name: string;
  value: string;
  domain: string | null;
  path: string | null;
  expires: string | null;
  expiresAt: number | null;
  maxAge: number | null;
  secure: boolean;
  httpOnly: boolean;
  sameSite: string | null;
  extensions: string[];
}

export interface ParseIssue {
  line: number;
  message: string;
  input: string;
}

export interface ParseResult {
  cookies: CookieRecord[];
  issues: ParseIssue[];
}
