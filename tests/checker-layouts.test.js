// Import checker v0.0.8: no wrong advice on layouts with signed amounts and a type column, on files without headings that have
// money out and money in apart, and on a second date column. All data is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', 'import-checker.html'), 'utf8');
const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('Import checker core'));
const box = { module: undefined }; new Function('globalThis', 'window', 'self', code).call(box, box, box, box);
const IC = box.IC || globalThis.IC;
const codes = csv => IC.check(csv, { today: '2026-12-31' }).findings.map(f => f.code);

test('a type column is only called the sign when no amount has one', () => {
  assert.ok(!codes('Date,Type,Description,Amount\n14 Dec 2026,POS,CAFE,-12.50\n15 Dec 2026,BAC,PAY,500.00\n').includes('drcr'));
  assert.ok(codes('Date,Type,Description,Amount\n14 Dec 2026,DR,CAFE,12.50\n15 Dec 2026,CR,PAY,500.00\n').includes('drcr'));
});
test('no headings, money out and money in apart: both columns are seen', () => {
  const c = codes('2026-12-14,CAFE,12.50,\n2026-12-15,PAY,,500.00\n');
  assert.ok(!c.includes('noamount')); assert.ok(c.includes('split'));
});
test('a second date column is not the amount; 0.00 in the other column is not money both ways', () => {
  const c = codes('"Buchungsdatum";"Wertstellung";"Zahler";"Betrag (€)"\n"14.12.26";"14.12.26";"Cafe";"-12,50"\n"15.12.26";"15.12.26";"Pay";"500,00"\n');
  assert.ok(c.includes('decimalcomma')); assert.ok(!c.includes('thousands'));
  assert.ok(!codes('Date,Description,Debit Amount,Credit Amount\n14/12/2026,A,12.50,0.00\n15/12/2026,B,0.00,5.00\n').includes('both'));
  assert.ok(codes('Date,Description,Debit Amount,Credit Amount\n14/12/2026,A,12.50,1.00\n15/12/2026,B,,5.00\n').includes('both'));
});
test('the column that says Debit or Credit is named, not another one called Type', () => {
  const f = IC.check('Date,Amount,Credit Debit Indicator,Type,Description\n14 Dec 2026,12.50,Debit,POS,CAFE\n15 Dec 2026,500.00,Credit,ACH,PAY\n', { today: '2026-12-31' }).findings.find(x => x.code === 'drcr');
  assert.match(f.problem, /"Credit Debit Indicator"/);
});
test('an empty Amount column beside filled Debit and Credit; an empty column beside a single amount', () => {
  const c = codes('Date,Description,Amount,Debit,Credit\n04/15/2026,A,,5.00,\n04/16/2026,B,,,"1,006.00"\n');
  assert.ok(!c.includes('noamount')); assert.ok(c.includes('thousands')); assert.ok(c.includes('split'));
  assert.ok(!codes('04/15/2026,,12.50,COFFEE\n04/16/2026,,5.00,TEA\n').includes('split'));
});
test('no headings, two amount columns and one bad line: only that line is reported', () => {
  const lines = csv => IC.check(csv, { today: '2026-12-31' }).findings.filter(f => f.line).map(f => `${f.line}:${f.code}`);
  const file = bad => `2026-04-13,A,303.85,,1000.00\n2026-04-14,B,${bad},1007.13\n2026-04-15,C,99.94,,1014.26\n2026-04-16,D,,364.42,1021.39\n`;
  assert.deepEqual(lines(file('(753.86),')), ['2:brackets']); assert.deepEqual(lines(file(',n/a')), ['2:badamount']);
  assert.deepEqual(lines(file(',')), ['2:noamount']); assert.deepEqual(lines(file('753.86,')), []);
});
