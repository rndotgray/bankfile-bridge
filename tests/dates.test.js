'use strict';
// v0.2.10: dates with a weekday, and Spanish month names (all sample data is made up)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadCore, loadPdfReader } = require('./load-core');

const B = loadCore();
const P = loadPdfReader();
const iso = d => d && `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;

test('dates with a weekday before or after them', () => {
  const cases = [['11/20/2026 TUE', 'MDY', '2026-11-20'], ['Tue, 11/03/2026', 'MDY', '2026-11-03'], ['20/11/2026 (Fri)', 'DMY', '2026-11-20'],
    ['Wednesday 11/04/2026', 'MDY', '2026-11-04'], ['Sun 01.03.2026', 'DMY', '2026-03-01'], ['Mar 5, 2026', 'MDY', '2026-03-05'],
    ['11/20/2026 XYZ', 'MDY', null]];
  for (const [s, o, want] of cases) assert.equal(iso(B.parseDate(s, o)), want, s);
});

test('a CSV whose dates carry a weekday converts (QuickBooks Online help names this bank layout)', () => {
  const csv = 'Date,Description,Amount\n11/02/2026 MON,PAYROLL ACME CO,"$2,150.00"\n11/03/2026 TUE,CITY WATER UTILITY,($48.17)\n,Total,"$2,101.83"\n';
  const r = B.convert(csv, {});
  assert.deepEqual([...r.transactions].map(t => iso(t.date)), ['2026-11-02', '2026-11-03']);
  assert.equal(B.toQBOnlineCSV(r, 'MDY', 'USD'), 'Date,Description,Amount\r\n11/02/2026,PAYROLL ACME CO,2150.00\r\n11/03/2026,CITY WATER UTILITY,-48.17\r\n');
});

test('Spanish month abbreviations ENE to DIC in CSV', () => {
  const ab = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  ab.forEach((m, i) => {
    for (const v of [`05-${m}-2026`, `05/${m}/2026`, `5 ${m.toLowerCase()}. 2026`, `05 ${m[0] + m.slice(1).toLowerCase()} 26`])
      assert.equal(iso(B.parseDate(v, 'DMY')), `2026-${String(i + 1).padStart(2, '0')}-05`, v);
  });
});

test('Spanish dates written out, septiembre, setiembre and SET', () => {
  const cases = [['5 de enero de 2026', '2026-01-05'], ['1 de diciembre del 2026', '2026-12-01'], ['15 septiembre 2026', '2026-09-15'],
    ['15 setiembre 2026', '2026-09-15'], ['15-SET-2026', '2026-09-15'], ['September 15, 2026', '2026-09-15'], ['5 de foo de 2026', null]];
  for (const [v, want] of cases) assert.equal(iso(B.parseDate(v, 'DMY')), want, v);
});

test('Spanish month names and dd-MON-yyyy dates in PDF tables', () => {
  const end = { y: 2026, m: 12, d: 31 };
  const cases = [['05 ENE', '2026-01-05'], ['05-ENE-2026', '2026-01-05'], ['05/ABR/2026', '2026-04-05'], ['5 de agosto de 2026', '2026-08-05'],
    ['15 SET', '2026-09-15'], ['15 septiembre 2026', '2026-09-15'], ['03 DIC 2026', '2026-12-03'], ['05-Jan-2026', '2026-01-05'], ['Jan 5', '2026-01-05']];
  for (const [v, want] of cases) assert.equal(P.readDate(v, 'DMY', end), want, v);
});

test('a made-up Spanish statement (semicolons, decimal comma) converts', () => {
  const r = B.convert(fs.readFileSync(path.join(__dirname, 'fixtures', 'es-months.csv'), 'utf8'), { currency: 'EUR' });
  assert.deepEqual([...r.transactions].map(t => iso(t.date)), ['2026-01-02', '2026-01-05', '2026-09-15', '2026-12-03']);
  assert.deepEqual([...r.transactions].map(t => t.amount), [185000, -6240, -4810, -10000]);
  assert.equal(r.meta.endingBalance, 213950);
});
