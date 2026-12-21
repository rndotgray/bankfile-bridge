// Open the real page in Chromium, load each of the 5 CSVs, download the QFX and compare it with the expected file.
// Also checks that the page makes no network requests and logs no script errors. Skipped when Playwright is missing.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { HTML } = require('./load-core');
const CASES = require('./cases');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const FIX = path.join(__dirname, 'fixtures');
const noServerTime = s => s.replace(/<DTSERVER>\d+/, '<DTSERVER>X');

test('the page converts the 5 CSVs to the expected QFX files', { skip: !chromium && 'playwright is not installed' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ acceptDownloads: true });
    const requests = [], errors = [];
    page.on('request', r => { if (!/^(file|blob|data):/.test(r.url())) requests.push(r.url()); });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + HTML);
    for (const c of CASES) {
      await page.setInputFiles('#file', path.join(FIX, c.file));
      await page.waitForSelector('#result:not(.hidden)');
      // the settings appear after a file is loaded; each change converts again
      await page.selectOption('#currency', c.currency);
      await page.fill('#acctId', '1234');
      await page.selectOption('#format', 'qfx');
      const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
      const got = fs.readFileSync(await dl.path(), 'utf8');
      const want = fs.readFileSync(path.join(FIX, 'expected', c.file.replace(/\.csv$/, '.qfx')), 'utf8');
      assert.equal(noServerTime(got), noServerTime(want), c.file);
    }
    assert.deepEqual(requests, [], 'no network requests');
    assert.deepEqual(errors, [], 'no script errors');
  } finally { await browser.close(); }
});

// The made-up bank PDFs (made by tests/make_pdf_samples.py): hidden text, picture rows, repeated lines
const PDFS = [
  { file: '01-hidden-text.pdf', count: 4, total: '2196.50', notes: [/Left out 19 piece\(s\) of text/, /4 the same colour as the background/, /3 invisible/, /8 covered by a box or picture/, /4 too small to read/], none: [/picture\(s\) \(page/, /HIDDEN/] },
  { file: '02-picture-rows.pdf', count: 3, total: '2282.90', notes: [/transaction table has picture\(s\) \(page 1: 2\)/], none: [/Left out/] },
  { file: '03-duplicate-lines.pdf', count: 5, total: '1016.90', notes: [/2026-07-20 -80\.00 ATM WITHDRAWAL MAIN ST \(2 times\)/, /4 drawn twice in the same place/], none: [/identical transactions/, /picture\(s\) \(page/] },
  { file: '04-shaded-visible.pdf', count: 4, total: '2196.50', notes: [], none: [/Left out/, /picture\(s\) \(page/, /Check these lines/] },
  { file: '05-uk-paid-out-in.pdf', count: 4, total: '2216.25', notes: [], none: [/Left out/] },
  { file: '06-amount-cr-dr.pdf', count: 4, total: '2216.25', notes: [], none: [/Left out/] },
  { file: '07-es-cargo-abono.pdf', count: 4, total: '2216.25', notes: [], none: [/Left out/] },
  { file: '08-es-importe.pdf', count: 4, total: '2216.25', notes: [], none: [/Left out/, /Saldo anterior/i] },
];

test('the page reads the made-up PDFs, leaves out hidden text and reports picture rows and repeated lines', { skip: !chromium && 'playwright is not installed' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const requests = [], errors = [];
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) requests.push(r.url()); });
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('file://' + HTML);
    for (const c of PDFS) {
      await page.evaluate(() => { document.querySelector('#result').classList.add('hidden'); document.querySelector('#error').textContent = ''; });
      await page.setInputFiles('#file', path.join(FIX, 'pdf', c.file));
      await page.waitForFunction(() => !document.querySelector('#result').classList.contains('hidden') || document.querySelector('#error').textContent);
      assert.equal(await page.textContent('#error'), '', c.file);
      const stats = await page.innerText('#stats');
      assert.match(stats, new RegExp(`Transactions\\s+${c.count}\\b`), `${c.file}: ${stats}`);
      assert.match(stats, new RegExp(`Net total\\s+${c.total.replace('.', '\\.')} USD`), `${c.file}: ${stats}`);
      const shown = (await page.innerText('#msgs')) + '\n' + (await page.innerText('#preview'));
      for (const re of c.notes) assert.match(shown, re, c.file);
      for (const re of c.none) assert.doesNotMatch(shown, re, c.file);
    }
    assert.deepEqual(requests, [], 'no network requests');
    assert.deepEqual(errors, [], 'no script errors');
  } finally { await browser.close(); }
});

test('a PDF with column names the reader does not know (Swedish) is refused with a message that says why, not "scanned"', { skip: !chromium && 'playwright is not installed' }, async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto('file://' + HTML);
    await page.setInputFiles('#file', path.join(FIX, 'pdf', '22-sv-uttag-insattning.pdf'));
    await page.waitForFunction(() => document.querySelector('#error').textContent);
    const err = await page.textContent('#error');
    assert.match(err, /Could not find a transaction table\. .*Dare, Avere, Af, Bij, Obciążenia, Uznania\)\. Other column names are not recognized yet\..*CSV download/);
    assert.doesNotMatch(err, /scanned/i);
    assert.ok(await page.locator('#result').evaluate(e => e.classList.contains('hidden')));
  } finally { await browser.close(); }
});
