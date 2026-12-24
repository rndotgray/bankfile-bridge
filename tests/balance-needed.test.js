// v0.2.27: a file without an ending balance used to get 0.00 with only a note. Now the person enters the balance and
// its date, or says it isn't known. Also: no advice to use another bank's INTU.BID. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { HTML } = require('./load-core');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const csv = (name, body) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(body) });
const NONE = csv('none.csv', 'Date,Description,Amount\n12/01/2026,SALARY,1000.00\n12/02/2026,GROCERIES,-50.00\n');
const ZERO = csv('zero.csv', 'Date,Description,Amount,Balance\n12/01/2026,SALARY,50.00,50.00\n12/02/2026,GROCERIES,-50.00,0.00\n');
const bal = s => [s.match(/<BALAMT>(.*)/)[1].trim(), s.match(/<DTASOF>(\d{8})/)[1]];

async function withPage(fn) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ acceptDownloads: true }), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto('file://' + HTML);
    await fn({ page,
      open: async f => { await page.setInputFiles('#file', f); await page.waitForSelector('#result:not(.hidden)'); const day = page.locator('.answer', { hasText: 'December 1' }).first(); if (await day.count()) await day.click(); /* 12/01: v0.2.45 asks */ },
      blocked: () => page.isDisabled('#download'),
      save: async () => { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]); return fs.readFileSync(await d.path(), 'utf8'); } });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}

test('no ending balance: QBO, QFX and OFX wait for the balance and its date; the QuickBooks Online CSV does not', { skip }, async () => {
  await withPage(async ({ page, open, blocked, save }) => {
    await open(NONE);
    for (const f of ['qbo', 'qfx', 'ofx']) { await page.selectOption('#format', f); assert.ok(await blocked(), f); }
    assert.match(await page.textContent('#need'), /No ending balance was found.*enter the balance and its date.*or choose/);
    assert.ok(await page.isVisible('#endBal'), 'Advanced opens');
    await page.selectOption('#format', 'qbocsv'); assert.ok(!await blocked());
    assert.equal(await save(), 'Date,Description,Amount\r\n12/01/2026,SALARY,1000.00\r\n12/02/2026,GROCERIES,-50.00\r\n');
    await page.selectOption('#format', 'qfx');
    await page.fill('#endBal', '1,234.50'); assert.ok(await blocked()); assert.match(await page.textContent('#need'), /date/);
    await page.check('#noBal'); assert.ok(await blocked(), 'a typed balance still needs its date'); await page.uncheck('#noBal');
    await page.fill('#endDate', '2026-12-04'); assert.ok(!await blocked()); assert.ok(await page.locator('#need.hidden').count());
    const out = await save();
    assert.deepEqual(bal(out), ['1234.50', '20261204']); assert.match(out, /<TRNAMT>1000\.00/); assert.match(out, /<TRNAMT>-50\.00/);
    await page.fill('#endBal', 'lots'); assert.ok(await blocked()); assert.match(await page.textContent('#need'), /not a number/);
    await page.fill('#endBal', '0'); assert.deepEqual(bal(await save()), ['0.00', '20261204'], 'a typed zero is a balance');
  });
});

test('0.00 is written only when the person says the balance is not known, with a warning, and not for the next file', { skip }, async () => {
  await withPage(async ({ page, open, blocked, save }) => {
    await open(NONE); await page.selectOption('#format', 'qfx');
    assert.doesNotMatch(await page.textContent('#msgs'), /0\.00 will be written/);
    await page.check('#noBal');
    assert.match(await page.textContent('#msgs'), /0\.00 will be written.*not your real balance/);
    assert.deepEqual(bal(await save()), ['0.00', '20261202']);
    await open(NONE); assert.ok(await blocked()); assert.ok(!await page.isChecked('#noBal'));
  });
});

test('a balance in the file, also a real 0.00, is used without asking', { skip }, async () => {
  await withPage(async ({ page, open, blocked, save }) => {
    await open(ZERO); await page.selectOption('#format', 'qfx');
    assert.ok(!await blocked()); assert.deepEqual(bal(await save()), ['0.00', '20261202']);
    assert.doesNotMatch(await page.textContent('#msgs'), /will be written/);
    await page.click('#advanced summary'); await page.fill('#endBal', 'x'); assert.ok(await blocked(), 'a typed balance that is not a number is not dropped quietly');
  });
});

test("no page or guide suggests using another bank's INTU.BID", () => {
  const root = path.join(__dirname, '..');
  const texts = [HTML, path.join(root, 'README.md'), ...fs.readdirSync(path.join(root, 'docs')).map(f => path.join(root, 'docs', f))];
  for (const f of texts) {
    const t = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(t, /have to be your own bank's|with 10898|to 10898, convert|or another bank that/, f);
  }
  assert.doesNotMatch(fs.readFileSync(HTML, 'utf8'), /value="10898"/);
});
