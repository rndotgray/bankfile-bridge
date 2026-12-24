// Before v0.2.26 every setting stayed when the next file was opened, so a card's sign flip, account number and
// balance went into the next account's file. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { HTML } = require('./load-core');

let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const FIX = path.join(__dirname, 'fixtures');
const csv = (name, body) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(body) });
const CARD = csv('my-card.csv', 'Date,Description,Amount\n12/02/2026,CORNER SHOP,40.00\n12/03/2026,FUEL,25.00\n');
const CHECKING = csv('everyday.csv', 'Date,Description,Amount\n12/01/2026,SALARY,1000.00\n12/02/2026,GROCERIES,-50.00\n');
const clean = s => s.replace(/<DTSERVER>\d+/, '<DTSERVER>X');

// the same file with the row limit off, as in the full version
function fullVersion() {
  const src = fs.readFileSync(HTML, 'utf8');
  assert.equal(src.split('const FREE_LIMIT = 10;').length, 2);
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bfb-')), 'full.html');
  fs.writeFileSync(f, src.replace('const FREE_LIMIT = 10;', 'const FREE_LIMIT = null;'));
  return f;
}
async function withPage(html, fn) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ acceptDownloads: true }), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto('file://' + html);
    const open = async f => { await page.setInputFiles('#file', f); await page.waitForSelector('#result:not(.hidden)'); };
    const answer = async t => { const b = page.locator('.answer', { hasText: t }).first(); if (await b.count()) await b.click(); };
    const save = async () => {
      await answer('December 1'); await answer('All money out'); // v0.2.45 asks when 12/01 can be read two ways, and when no amount has a sign
      if (await page.isDisabled('#download')) await page.check('#noBal'); // these CSVs have no balance (v0.2.27 asks)
      const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]); return clean(fs.readFileSync(await d.path(), 'utf8'));
    };
    await fn(page, open, save);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
async function changeEverything(page) {
  await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
  await page.selectOption('#acctType', 'CREDITCARD');
  for (const [id, v] of [['acctId', '1111'], ['bankId', '123456789'], ['intuBid', '10898'], ['openBal', '5.00'], ['endBal', '-65.00'], ['endDate', '2026-12-05']]) await page.fill('#' + id, v);
  await page.check('#noBal');
  await page.selectOption('#currency', 'JPY');
  await page.selectOption('#dateOrder', 'DMY');
  await page.selectOption('#dateColumn', 'transaction');
  await page.check('#invert');
}

for (const [label, html] of [['free', () => HTML], ['full', fullVersion]]) {
  test(`${label} version: the next file comes out as if it was the first one opened`, { skip }, async () => {
    const file = html();
    let first;
    await withPage(file, async (page, open, save) => { await open(CHECKING); await page.selectOption('#format', 'qfx'); first = await save(); });
    assert.match(first, /<ACCTTYPE>CHECKING/); assert.match(first, /<TRNAMT>1000\.00/); assert.match(first, /<TRNAMT>-50\.00/);
    await withPage(file, async (page, open, save) => {
      await open(CARD); await page.selectOption('#format', 'qfx'); await changeEverything(page);
      assert.match(await save(), /<CCACCTFROM>/);
      await open(CHECKING);
      assert.equal(await page.inputValue('#format'), 'qfx', 'the output format is about the software, not the file: it stays');
      assert.equal(await save(), first);
      assert.match(await page.textContent('#resetNote'), /cleared \(account type, account number, currency, date order, date column, Flip signs, bank ID, INTU\.BID, opening balance, ending balance, balance date, 0\.00 for an unknown balance\)/);
      await open(CHECKING); await open(CHECKING);
      assert.equal(await page.textContent('#resetNote'), '', 'nothing was changed, nothing to say');
    });
  });

  test(`${label} version: a file name with "card" does not make the next file a card`, { skip }, async () => {
    await withPage(html(), async (page, open, save) => {
      await page.waitForSelector('#drop');
      await open(CARD); assert.equal(await page.inputValue('#acctType'), 'CREDITCARD');
      await open(CHECKING); assert.equal(await page.inputValue('#acctType'), 'CHECKING');
      await open(CARD); await page.click('#trySample');
      assert.equal(await page.inputValue('#acctType'), 'CHECKING');
      await open(CARD); await open(path.join(FIX, 'pdf', '05-uk-paid-out-in.pdf'));
      assert.equal(await page.inputValue('#acctType'), 'CHECKING');
    });
  });
}

test('full version: several files at once start from the defaults too', { skip }, async () => {
  await withPage(fullVersion(), async (page, open, save) => {
    await open(CARD); await page.selectOption('#format', 'qfx'); await changeEverything(page);
    await open([CHECKING, csv('everyday-2.csv', 'Date,Description,Amount\n12/08/2026,REFUND,20.00\n')]);
    const out = await save();
    assert.match(out, /<ACCTTYPE>CHECKING/); assert.match(out, /<ACCTID>0000/); assert.match(out, /<TRNAMT>1000\.00/); assert.match(out, /<TRNAMT>20\.00/);
    assert.doesNotMatch(out, /-65\.00|10898|123456789|JPY/);
  });
});

test('a file that cannot be read leaves nothing of the file before on the page', { skip }, async () => {
  await withPage(HTML, async (page, open) => {
    await open(CHECKING);
    await page.setInputFiles('#file', path.join(FIX, 'pdf', '22-sv-uttag-insattning.pdf'));
    await page.waitForFunction(() => document.querySelector('#error').textContent);
    assert.ok(await page.locator('#result').evaluate(e => e.classList.contains('hidden')));
    for (const body of ['', '\n\n']) {
      await open(CHECKING);
      await page.setInputFiles('#file', csv('empty.csv', body));
      await page.waitForTimeout(300);
      assert.ok(await page.locator('#result').evaluate(e => e.classList.contains('hidden')));
      assert.notEqual(await page.textContent('#error'), '', 'says why');
    }
  });
});

test('a slow file does not show up after a newer one was opened', { skip }, async () => {
  await withPage(HTML, async (page, open, save) => {
    await page.setInputFiles('#file', path.join(FIX, 'pdf', '05-uk-paid-out-in.pdf'));
    await open(CHECKING);
    await page.waitForTimeout(1500);
    assert.match(await page.textContent('#fileInfo'), /everyday\.csv/);
    await page.selectOption('#format', 'qfx');
    assert.match(await save(), /SALARY/);
  });
});
