// v0.2.43 and v0.2.44: PDF layouts that used to come out wrong without a word. Each one is now read right, or the page asks before the download.
// The PDFs in fixtures/pdf-forms are made up; fixtures/pdf-forms/expected.json was written by hand, not by the page.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { HTML } = require('./load-core');
const DIR = path.join(__dirname, 'fixtures/pdf-forms'), CASES = require('./fixtures/pdf-forms/expected.json');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
let browser;
test.after(() => browser && browser.close());
const rowsOf = page => page.evaluate(() => [...document.querySelectorAll('#preview tr')].slice(1).map(r => [r.cells[0].innerText, r.cells[r.cells.length - 1].innerText].join(' ')).sort());
const want = rows => rows.map(([d, , a]) => `${d} ${a}`).sort();

for (const c of CASES) test(`${c.id}: ${c.what}`, { skip }, async () => {
  browser = browser || await chromium.launch();
  const page = await browser.newPage(), open = async () => { await page.goto('file://' + HTML); await page.setInputFiles('#file', path.join(DIR, c.id + '.pdf')); await page.waitForSelector('#result:not(.hidden)'); };
  await open();
  if (c.signs) { // held until the signs are turned
    assert.match(await page.innerText('#need'), /purchases are positive and payments negative/); assert.ok(await page.isDisabled('#download'));
    await page.click('.answer:text-is("Flip the signs")');
  }
  if (c.asks) { assert.match(await page.innerText('#need'), new RegExp(c.asks)); assert.ok(await page.isDisabled('#download')); }
  else assert.doesNotMatch(await page.innerText('#need'), /read wrong|more than one account|two ways|seem to be visible/);
  if (c.answer) await page.click(`.answer:text-is("${c.answer}")`);
  if (c.accounts) for (let k = 0; k < c.accounts.length; k++) {
    await open(); await page.locator('.answer').nth(k).click(); assert.deepEqual(await rowsOf(page), want(c.accounts[k]));
  }
  if (c.rows) {
    const shown = await rowsOf(page), all = want(c.rows);
    assert.match(await page.innerText('#fileInfo'), new RegExp(`\\b${all.length} transaction lines found`));
    if (shown.length === all.length) assert.deepEqual(shown, all); else for (const r of shown) assert.ok(all.includes(r), r); // a long list is shown in part
  }
  await page.close();
});
