import test from 'node:test';
import assert from 'node:assert/strict';
import { parseHeaders } from '../src/parse.ts';

test('parses a simple header', () => {
  const result = parseHeaders('Set-Cookie: sid=abc; Path=/; HttpOnly');
  assert.equal(result.issues.length, 0);
  assert.equal(result.cookies.length, 1);
  const cookie = result.cookies[0];
  assert.equal(cookie.name, 'sid');
  assert.equal(cookie.value, 'abc');
  assert.equal(cookie.path, '/');
  assert.equal(cookie.httpOnly, true);
  assert.equal(cookie.secure, false);
});

test('keeps expires text and parses epoch', () => {
  const result = parseHeaders('sid=abc; Expires=Wed, 21 Oct 2015 07:28:00 GMT; Secure');
  const cookie = result.cookies[0];
  assert.equal(cookie.expires, 'Wed, 21 Oct 2015 07:28:00 GMT');
  assert.equal(cookie.expiresAt, 1445412480000);
  assert.equal(cookie.secure, true);
});

test('reads max-age and same-site', () => {
  const result = parseHeaders('Set-Cookie: theme=dark; Max-Age=3600; SameSite=lax');
  const cookie = result.cookies[0];
  assert.equal(cookie.maxAge, 3600);
  assert.equal(cookie.sameSite, 'Lax');
});

test('keeps invalid expiry without epoch', () => {
  const result = parseHeaders('sid=abc; Expires=not-a-date');
  assert.equal(result.cookies[0].expires, 'not-a-date');
  assert.equal(result.cookies[0].expiresAt, null);
});

test('accepts zero max-age', () => {
  const result = parseHeaders('sid=abc; Max-Age=0');
  assert.equal(result.cookies[0].maxAge, 0);
});

test('unquotes quoted values', () => {
  const result = parseHeaders('note="hello world"; Path=/');
  assert.equal(result.cookies[0].value, 'hello world');
});

test('records malformed lines', () => {
  const result = parseHeaders('not-a-cookie\nsid=abc');
  assert.equal(result.cookies.length, 1);
  assert.equal(result.issues.length, 1);
  assert.equal(result.issues[0].line, 1);
});

test('ignores blanks and comments', () => {
  const result = parseHeaders('\n# comment\nsid=abc\n');
  assert.equal(result.cookies.length, 1);
  assert.equal(result.issues.length, 0);
});
