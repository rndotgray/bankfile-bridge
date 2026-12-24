// v0.2.45: QuickBooks Online takes up to 1,000 rows and 350 KB in one CSV, and words with a drawn space between them stay apart.
const test = require('node:test');
const assert = require('node:assert/strict');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';
const csv = (n, desc) => 'Date,Description,Amount\n' + Array.from({ length: n }, (_, i) => `2026-0${1 + i % 9}-1${i % 10},${desc} ${i},-${i + 1}.00\n`).join('');

test('a CSV for QuickBooks Online above the limits gets a note, other formats do not', { skip }, async () => {
  const full = require('fs').readFileSync(HTML, 'utf8').replace(/const FREE_LIMIT = \d+;/, 'const FREE_LIMIT = null;'), file = require('path').join(require('os').tmpdir(), `full-${process.pid}.html`);
  require('fs').writeFileSync(file, full);
  const browser = await chromium.launch(), page = await browser.newPage();
  const notes = async (text, format) => {
    await page.goto('file://' + file); await page.setInputFiles('#file', { name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from(text) });
    await page.waitForSelector('#result:not(.hidden)'); await page.selectOption('#format', format); return page.innerText('#msgs');
  };
  assert.match(await notes(csv(1001, 'SHOP'), 'qbocsv'), /up to 1,000 rows and 350 KB.*1,001 transactions/);
  assert.doesNotMatch(await notes(csv(1000, 'SHOP'), 'qbocsv'), /1,000 rows/);
  assert.match(await notes(csv(900, 'LONG '.repeat(80)), 'qbocsv'), /900 transactions and \d{3} KB/);
  assert.doesNotMatch(await notes(csv(1001, 'SHOP'), 'qfx'), /1,000 rows/);
  const joined = pieces => page.evaluate(p => BFBPDF.groupLines(p)[0].text, pieces);
  const at = (str, x, w) => ({ str, x, y: 10, w });
  assert.equal(await joined([at('Green Mobile Phone', 84.4, 95.1), at(' ', 179.5, 0.7), at('Bill', 180.2, 8.5)]), 'Green Mobile Phone Bill');
  assert.equal(await joined([at('PAY', 84.4, 15), at('ROLL', 99.5, 18)]), 'PAYROLL');
  await browser.close(); require('fs').unlinkSync(file);
});
