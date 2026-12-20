'use strict';
// Full version: combine several CSV statements of one account into one file (all fixtures are made up)
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadCore, HTML } = require('./load-core');

const B = loadCore();
const DIR = path.join(__dirname, 'fixtures', 'batch');
const OCT = 'checking-2026-10.csv', OVERLAP = 'checking-2026-10-20-to-11-15.csv';
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');
const iso = d => `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`;
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip the browser test without it */ }

test('combine: a transaction in two files is kept once; identical transactions inside one file both stay', () => {
  const a = B.convert(read(OCT), {}), b = B.convert(read(OVERLAP), {});
  const m = B.mergeResults([a, b], [OCT, OVERLAP]);
  assert.equal(a.transactions.length, 5); assert.equal(b.transactions.length, 5);
  assert.equal(m.transactions.length, 8, '5 + 5 minus 2 in both files');
  assert.equal(m.meta.repeated, 2);
  assert.deepEqual([...m.transactions].map(t => iso(t.date)),
    ['2026-10-01', '2026-10-05', '2026-10-05', '2026-10-20', '2026-10-28', '2026-11-01', '2026-11-05', '2026-11-15'], 'in date order');
  assert.equal([...m.transactions].filter(t => t.desc === 'COFFEE CART' && t.date.m === 10).length, 2, 'both identical 10/05 transactions stay');
  assert.equal(new Set([...m.transactions].map(t => t.fitid)).size, 8, 'FITIDs are unique');
  assert.equal(m.transactions[0].source, OCT);
  assert.equal(m.transactions[7].source, OVERLAP);
  assert.ok([...m.warnings].some(w => /2 transaction\(s\) appeared in more than one file/.test(w)));
});

test('combine: total, period and ending balance come from the combined transactions', () => {
  const m = B.mergeResults([B.convert(read(OCT), {}), B.convert(read(OVERLAP), {})], [OCT, OVERLAP]);
  assert.equal(m.meta.total, 200000 - 450 * 3 - 8000 - 5525 + 200000 - 120000);
  assert.equal(m.meta.start, '20261001'); assert.equal(m.meta.end, '20261115');
  assert.equal(m.meta.endingBalance, 315125, 'balance of the file that reaches furthest');
  assert.equal(m.meta.files, 2);
  const ofx = B.toOFX(m, 'qfx', { id: '1234' });
  assert.equal((ofx.match(/<STMTTRN>/g) || []).length, 8);
  assert.match(ofx, /<BALAMT>3151\.25/);
  assert.ok(ofx.indexOf('<SIGNONMSGSRSV1>') < ofx.indexOf('<BANKMSGSRSV1>'));
});

test('combine: file order does not change the result', () => {
  const a = B.convert(read(OCT), {}), b = B.convert(read(OVERLAP), {});
  const ids = r => [...r.transactions].map(t => t.fitid);
  assert.deepEqual(ids(B.mergeResults([b, a], [OVERLAP, OCT])), ids(B.mergeResults([a, b], [OCT, OVERLAP])));
});

test('combine: refuses currencies with different decimal places', () => {
  const usd = B.convert(read(OCT), { currency: 'USD' });
  const jpy = B.convert('Date,Description,Amount\n2026-11-01,SHOP,-500\n', { currency: 'JPY' });
  assert.throws(() => B.mergeResults([usd, jpy], [OCT, 'yen.csv']), /different number of decimal places/);
});

function editions() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-batch-'));
  const free = fs.readFileSync(HTML, 'utf8');
  assert.equal((free.match(/^  const FREE_LIMIT = 10;$/gm) || []).length, 1);
  const paid = free.replace(/^  const FREE_LIMIT = 10;$/m, '  const FREE_LIMIT = null;');
  fs.writeFileSync(path.join(dir, 'free.html'), free); fs.writeFileSync(path.join(dir, 'paid.html'), paid);
  return dir;
}

test('browser: the full version combines two CSVs into one QFX; the free version reads only the first', { skip: !chromium && 'playwright is not installed' }, async () => {
  const dir = editions();
  const browser = await chromium.launch();
  try {
    const errors = [];
    const files = [path.join(DIR, OCT), path.join(DIR, OVERLAP)];
    const qfx = async page => {
      await page.selectOption('#format', 'qfx');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
      return { name: dl.suggestedFilename(), text: fs.readFileSync(await dl.path(), 'utf8') };
    };

    const paid = await browser.newPage({ acceptDownloads: true });
    paid.on('pageerror', e => errors.push(String(e)));
    await paid.goto('file://' + path.join(dir, 'paid.html'));
    assert.equal(await paid.locator('#file').evaluate(e => e.multiple), true);
    await paid.setInputFiles('#file', files);
    await paid.waitForSelector('#result:not(.hidden)');
    assert.match(await paid.textContent('#stats'), /Files combined\s*2/);
    assert.match(await paid.textContent('#fileInfo'), /^2 files: checking-2026-10\.csv/);
    assert.match(await paid.textContent('#msgs'), /2 transaction\(s\) appeared in more than one file/);
    const p = await qfx(paid);
    assert.equal((p.text.match(/<STMTTRN>/g) || []).length, 8);
    assert.equal(p.name, 'combined-checking-2026-10.qfx');

    // files with different columns are refused, not mixed
    await paid.setInputFiles('#file', [path.join(DIR, OCT), path.join(DIR, 'other-layout.csv')]);
    await paid.waitForSelector('#error .err');
    assert.match(await paid.textContent('#error'), /other-layout\.csv has different columns/);

    const free = await browser.newPage({ acceptDownloads: true });
    free.on('pageerror', e => errors.push(String(e)));
    await free.goto('file://' + path.join(dir, 'free.html'));
    assert.equal(await free.locator('#file').evaluate(e => e.multiple), false);
    // the free version, given two files by drag and drop, reads only the first
    await free.evaluate(async ([a, b]) => {
      const dt = new DataTransfer();
      dt.items.add(new File([a], 'checking-2026-10.csv', { type: 'text/csv' }));
      dt.items.add(new File([b], 'checking-2026-10-20-to-11-15.csv', { type: 'text/csv' }));
      document.getElementById('drop').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
    }, [read(OCT), read(OVERLAP)]);
    await free.waitForSelector('#result:not(.hidden)');
    assert.match(await free.textContent('#batchNote'), /Free version: converts one file at a time, so only checking-2026-10\.csv was read/);
    const f = await qfx(free);
    assert.equal((f.text.match(/<STMTTRN>/g) || []).length, 5, 'the 5 transactions of the first file (under the 10 limit)');
    assert.deepEqual(errors, []);
  } finally { await browser.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
