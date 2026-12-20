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
