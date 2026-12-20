'use strict';
// Balance check (opening balance + transactions = closing balance) and Spanish month names in dates. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadCore, loadPdfReader, HTML } = require('./load-core');

const B = loadCore();
const P = loadPdfReader();
const FIX = path.join(__dirname, 'fixtures');
const read = f => fs.readFileSync(path.join(FIX, f), 'utf8');
const iso = d => d && `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip if missing */ }

test('balance: says nothing when the balance column adds up (oldest or newest first)', () => {
  const a = B.convert(read('batch/checking-2026-10.csv'), {});
  assert.equal(a.balanceCheck.mismatches.length, 0);
  assert.equal(a.balanceCheck.order, 'oldest first');
  assert.equal(a.balanceCheck.opening, 50000);
  assert.equal(a.balanceCheck.closing, 235575);
  assert.ok(![...a.warnings].some(w => /add up/.test(w)));
  const b = B.convert(read('balance-newest-first.csv'), {});
  assert.equal(b.balanceCheck.order, 'newest first');
  assert.equal(b.balanceCheck.mismatches.length, 0);
  assert.equal(b.balanceCheck.opening, 50000);
  assert.equal(b.balanceCheck.closing, 235575);
});

test('balance: a missing transaction shows its line and the difference', () => {
  const r = B.convert(read('balance-missing-row.csv'), {});
  assert.equal(r.balanceCheck.mismatches.length, 1);
  assert.deepEqual({ ...r.balanceCheck.mismatches[0] }, { line: 4, expected: 241550, got: 239100, diff: -2450 });
  const w = [...r.warnings].find(x => /doesn't add up/.test(x));
  assert.match(w, /at 1 line\(s\): line 4 shows 2391\.00, expected 2415\.50 \(off by -24\.50\)/);
  assert.match(w, /missing from the file, listed twice, or have the wrong sign/);
});

test('balance: typed opening and ending balances are checked against the total', () => {
  const csv = read('batch/checking-2026-10.csv'); // total 1855.75
  let r = B.convert(csv, { openingBalance: 50000, endingBalance: 235575 });
  assert.ok(![...r.warnings].some(w => /Opening balance/.test(w)));
  assert.deepEqual([...r.balanceCheck.checked], ['balance column', 'opening and ending balance']);
  r = B.convert(csv, { openingBalance: 50000, endingBalance: 240000 });
  assert.match([...r.warnings].join(' '), /Opening balance 500\.00 plus these transactions \(1855\.75\) makes 2355\.75, but the ending balance is 2400\.00 \(off by 44\.25\)/);
  // checked even without a balance column, if balances were typed
  const plain = 'Date,Description,Amount\n11/01/2026,A,-10.00\n11/02/2026,B,25.00\n';
  r = B.convert(plain, { openingBalance: 10000, endingBalance: 11500 });
  assert.deepEqual([...r.balanceCheck.checked], ['opening and ending balance']);
  assert.equal(r.balanceCheck.mismatches.length, 0);
  assert.equal(B.convert(plain, {}).balanceCheck, null, 'null when there is nothing to check');
});

test('balance: when the free version stops early, typed balances are not checked, and it says so', () => {
  const rows = ['Date,Description,Amount'];
  for (let d = 1; d <= 12; d++) rows.push(`11/${String(d).padStart(2, '0')}/2026,ITEM ${d},-1.00`);
  const r = B.convert(rows.join('\n'), { maxRows: 10, openingBalance: 10000, endingBalance: 8800 });
  assert.equal(r.transactions.length, 10);
  assert.match([...r.warnings].join(' '), /were not checked, because the free version converted only part of the file/);
  assert.equal(r.balanceCheck.mismatches.length, 0);
});

test('Spanish: the 12 month abbreviations (ENE to DIC) in a CSV', () => {
  const ab = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  ab.forEach((m, i) => {
    for (const v of [`05-${m}-2026`, `05/${m}/2026`, `5 ${m.toLowerCase()}. 2026`, `05 ${m[0] + m.slice(1).toLowerCase()} 26`])
      assert.equal(iso(B.parseDate(v, 'DMY')), `2026-${String(i + 1).padStart(2, '0')}-05`, v);
  });
});

test('Spanish: written-out dates, septiembre and setiembre (SET)', () => {
  const cases = [['5 de enero de 2026', '2026-01-05'], ['1 de diciembre del 2026', '2026-12-01'], ['15 septiembre 2026', '2026-09-15'],
    ['15 setiembre 2026', '2026-09-15'], ['15-SET-2026', '2026-09-15'], ['3 diciembre 2026', '2026-12-03'],
    ['September 15, 2026', '2026-09-15'], ['05-Jan-2026', '2026-01-05'], ['5 de foo de 2026', null]];
  for (const [v, want] of cases) assert.equal(iso(B.parseDate(v, 'DMY')), want, v);
});

test('Spanish: dates in a PDF table ("05 ENE" without a year takes the statement period\'s year)', () => {
  const end = { y: 2026, m: 12, d: 31 };
  const cases = [['05 ENE', '2026-01-05'], ['05-ENE-2026', '2026-01-05'], ['05/ABR/2026', '2026-04-05'], ['5 de agosto de 2026', '2026-08-05'],
    ['15 SET', '2026-09-15'], ['15 septiembre 2026', '2026-09-15'], ['03 DIC 2026', '2026-12-03'], ['05-Jan-2026', '2026-01-05'], ['Jan 5', '2026-01-05']];
  for (const [v, want] of cases) assert.equal(P.readDate(v, 'DMY', end), want, v);
});

test('Spanish: a made-up statement (semicolons, decimal commas, ENE to DIC) converts and the balance adds up', () => {
  const r = B.convert(read('es-meses.csv'), { currency: 'EUR' });
  assert.deepEqual([...r.transactions].map(t => iso(t.date)), ['2026-01-02', '2026-01-05', '2026-09-15', '2026-12-03']);
  assert.deepEqual([...r.transactions].map(t => t.amount), [185000, -6240, -4810, -10000]);
  assert.equal(r.meta.endingBalance, 213950);
  assert.equal(r.balanceCheck.mismatches.length, 0);
  assert.match(B.toOFX(r, 'ofx', { currency: 'EUR' }), /<DTPOSTED>20260915/);
});

test('browser: shows lines where the balance doesn\'t add up, and a mismatch with typed balances', { skip: !chromium && 'playwright is not installed' }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-bal-'));
  const paid = fs.readFileSync(HTML, 'utf8').replace(/^  const FREE_LIMIT = 10;$/m, '  const FREE_LIMIT = null;');
  fs.writeFileSync(path.join(dir, 'paid.html'), paid);
  const browser = await chromium.launch();
  try {
    const errors = [];
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto('file://' + HTML);
    await page.setInputFiles('#file', path.join(FIX, 'balance-missing-row.csv'));
    await page.waitForSelector('#result:not(.hidden)');
    assert.match(await page.textContent('#msgs'), /line 4 shows 2391\.00, expected 2415\.50/);
    await page.setInputFiles('#file', path.join(FIX, 'batch', 'checking-2026-10.csv'));
    await page.waitForFunction(() => /Transactions\s*5/.test(document.getElementById('stats').textContent));
    assert.doesNotMatch(await page.textContent('#msgs'), /add up|Opening balance/);
    await page.evaluate(() => document.getElementById('openBal').closest('details').open = true); // open Advanced
    await page.fill('#openBal', '500.00');
    await page.fill('#endBal', '2400.00');
    await page.waitForFunction(() => /off by 44\.25/.test(document.getElementById('msgs').textContent));
    await page.fill('#endBal', '2355.75');
    await page.waitForFunction(() => !/Opening balance/.test(document.getElementById('msgs').textContent));

    // full version, combining: typed balances are checked once, for the whole combined period
    const p2 = await browser.newPage();
    p2.on('pageerror', e => errors.push(String(e)));
    await p2.goto('file://' + path.join(dir, 'paid.html'));
    await p2.setInputFiles('#file', [path.join(FIX, 'batch', 'checking-2026-10.csv'), path.join(FIX, 'batch', 'checking-2026-10-20-to-11-15.csv')]);
    await p2.waitForSelector('#result:not(.hidden)');
    await p2.evaluate(() => document.getElementById('openBal').closest('details').open = true);
    await p2.fill('#openBal', '500.00');
    await p2.fill('#endBal', '3151.25');
    await p2.waitForFunction(() => /Files combined\s*2/.test(document.getElementById('stats').textContent));
    assert.doesNotMatch(await p2.textContent('#msgs'), /Opening balance|add up/);
    await p2.fill('#endBal', '3000.00');
    await p2.waitForFunction(() => /makes 3151\.25, but the ending balance is 3000\.00/.test(document.getElementById('msgs').textContent));
    assert.deepEqual(errors, []);
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
