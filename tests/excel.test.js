import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseWorkbook } from '../src/excel.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('parses the bundled sample xlsx', () => {
  const file = fs.readFileSync(path.join(root, 'public', 'sample-employees.xlsx'));
  const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
  const { rows, sheetName, headerRow, skipped } = parseWorkbook(buffer);
  assert.equal(sheetName, '員工名單');
  assert.equal(headerRow, 1);
  assert.equal(skipped, 0);
  assert.equal(rows.length, 10);
  assert.equal(rows[0].employee_id, 'A001');
  assert.equal(rows[0].name_zh, '張志明');
  assert.equal(rows[0].name_en, 'Ming Chang');
  // Row A010 has no English name, and A003 has no phone.
  assert.equal(rows[9].name_en, '');
  assert.equal(rows[2].phone, '');
});

test('parses CSV with English headers and restores a lost leading zero', () => {
  const csv = [
    'employee id,name,mobile,mail',
    'X1,王大明,912345678,a@example.com',
    'X2,李大文,0912 345 678,b@example.com',
    ',,0912 345 678,',
  ].join('\n');
  const bytes = new TextEncoder().encode(csv);
  const { rows, skipped } = parseWorkbook(bytes.buffer);
  assert.equal(skipped, 1);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].employee_id, 'X1');
  assert.equal(rows[0].phone, '0912345678');
  assert.equal(rows[0].email, 'a@example.com');
  assert.equal(rows[1].name_zh, '李大文');
});

test('reports a helpful error for files without a recognisable header', () => {
  const csv = 'foo,bar\n1,2';
  const bytes = new TextEncoder().encode(csv);
  assert.throws(() => parseWorkbook(bytes.buffer), /找不到可辨識的欄位標題/);
});
