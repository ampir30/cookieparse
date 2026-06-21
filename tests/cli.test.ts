import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTable, parseArgs } from '../src/cli.ts';
import { parseHeaders } from '../src/parse.ts';

test('formats a cookie table', () => {
  const result = parseHeaders('Set-Cookie: sid=abc; Path=/; HttpOnly; SameSite=Strict');
  const table = formatTable(result.cookies);
  assert.match(table, /^NAME/);
  assert.match(table, /sid/);
  assert.match(table, /HttpOnly/);
  assert.match(table, /SameSite=Strict/);
});

test('parses cli arguments', () => {
  assert.deepEqual(parseArgs(['headers.txt', '--json']), { file: 'headers.txt', json: true });
  assert.equal(parseArgs(['--json']), null);
  assert.equal(parseArgs(['one.txt', 'two.txt']), null);
});
