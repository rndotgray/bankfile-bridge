// v0.2.29: places where a first try stopped. The balance printed in a PDF can be used with one click, the free version
// says how many transactions there are, and what blocks the download comes before the other notes. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const { HTML } = require('./load-core');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
const skip = !chromium && 'playwright is not installed';

// a one-page PDF: [text, x, y] items in Courier
function pdf(items) {
  const body = 'BT /F1 10 Tf ' + items.map(([t, x, y]) => `1 0 0 1 ${x} ${y} Tm (${t.replace(/[()\\]/g, '\\$&')}) Tj`).join(' ') + ' ET';
  const objs = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${body.length}>>stream\n${body}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Courier>>'];
  let out = '%PDF-1.4\n'; const at = objs.map((o, i) => { const n = out.length; out += `${i + 1} 0 obj${o}endobj\n`; return n; }), x = out.length;
  return Buffer.from(out + `xref\n0 6\n0000000000 65535 f \n${at.map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`, 'latin1');
}
// 12 withdrawals of 10.00 and a summary at the top
const statement = (summary, name = 'statement.pdf') => ({ name, mimeType: 'application/pdf', buffer: pdf([
  ['Statement period 06/01/2026 - 06/30/2026', 60, 740], ...summary.map((t, i) => [t, 60, 720 - 12 * i]),
  ['Date', 60, 640], ['Description', 145, 640], ['Amount', 480, 640],
  ...Array.from({ length: 12 }, (_, i) => [[`06/${String(i + 2).padStart(2, '0')}/2026`, 60, 624 - 14 * i], [`Example shop ${String.fromCharCode(65 + i)}`, 145, 624 - 14 * i], ['-10.00', 480, 624 - 14 * i]]).flat()]) });

async function withPage(fn) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ acceptDownloads: true }), errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.goto('file://' + HTML);
    await fn(page, async (f, format = 'qfx') => { await page.setInputFiles('#file', f); await page.waitForSelector('#result:not(.hidden)'); await page.selectOption('#format', format); });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
const save = async page => { const [d] = await Promise.all([page.waitForEvent('download'), page.click('#download')]); return fs.readFileSync(await d.path(), 'utf8'); };

test('PDF: the printed ending balance is offered, not used without asking', { skip }, () => withPage(async (page, open) => {
  await open(statement(['Beginning balance $1,000.00', 'Ending balance $880.00']));
  assert.ok(await page.isDisabled('#download'));
  assert.equal(await page.innerText('#useBal'), 'Use 880.00 as of 2026-06-30');
  assert.doesNotMatch(await page.innerText('#result'), /No ending balance was found/);
  await page.click('#useBal');
  assert.deepEqual([await page.inputValue('#endBal'), await page.inputValue('#endDate'), await page.isDisabled('#download')], ['880.00', '2026-06-30', false]);
  const out = await save(page); assert.match(out, /<BALAMT>880\.00/); assert.match(out, /<DTASOF>20260630/);
}));
test('PDF: no button for a card, for "New balance", or when the statement has several ending balances', { skip }, () => withPage(async (page, open) => {
  for (const f of [statement(['Ending balance $880.00'], 'visa.pdf'), statement(['New balance $880.00']), statement(['Ending balance $880.00', 'Ending balance $5,000.00'])]) {
    await open(f); assert.equal(await page.locator('#useBal').count(), 0); assert.ok(await page.isDisabled('#download')); assert.match(await page.innerText('#msgs'), /The statement shows/);
  }
  await open(statement([])); assert.match(await page.innerText('#need'), /No ending balance was found in this file/);
}));
test('the free version says how many transactions there are, and the blocking box comes first', { skip }, () => withPage(async (page, open) => {
  await open(statement([]));
  assert.match(await page.innerText('#msgs'), /only the first 10 of 12 transactions were converted/);
  const y = async s => (await page.locator(s).boundingBox()).y; assert.ok(await y('#need') < await y('#msgs')); assert.ok(await y('#msgs') < await y('#download'));
}));
test('PDF: "Balance on 06/01" and "Balance on 06/30" are used only if they add up with the transactions', { skip }, () => withPage(async (page, open) => {
  await open(statement(['Balance on 06/01     $1,000.00', 'Balance on 07/01       $880.00']));
  assert.equal(await page.innerText('#useBal'), 'Use 880.00 as of 2026-07-01');
  await open(statement(['Balance on 06/01     $1,000.00', 'Balance on 06/30       $890.00']));
  assert.equal(await page.locator('#useBal').count(), 0); assert.match(await page.innerText('#need'), /No ending balance was found/);
}));
test('an account type set from the file name is reset without a note; one chosen by the person is named', { skip }, () => withPage(async (page, open) => {
  const csv = name => ({ name, mimeType: 'text/csv', buffer: Buffer.from('Date,Description,Amount\n12/01/2026,SALARY,1000.00\n') });
  await open(csv('visa.csv')); await open(csv('checking.csv'));
  assert.deepEqual([await page.inputValue('#acctType'), await page.innerText('#resetNote')], ['CHECKING', '']);
  await page.selectOption('#acctType', 'SAVINGS'); await open(csv('checking.csv'));
  assert.match(await page.innerText('#resetNote'), /account type/);
}));

test('a file without headings says the columns were guessed; the account number note comes last', { skip }, () => withPage(async (page, open) => {
  await open({ name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.from('2026-06-01,SHOP A,-10.00,90.00\n2026-06-02,SHOP A,-20.00,70.00\n2026-06-03,EMPLOYER,50.00,120.00\n') });
  const notes = await page.locator('#msgs > div').allInnerTexts();
  assert.match(notes.join('\n'), /so we guessed the columns and may be wrong\. Check Date, Description and Amount/);
  assert.match(notes.at(-1), /^Account number and bank ID are still placeholders/); assert.match(notes.at(-1), /Use a different number for each account/);
}));
test('without JavaScript the page says that it cannot work here', { skip }, async () => {
  const browser = await chromium.launch();
  try {
    for (const on of [false, true]) { const p = await (await browser.newContext({ javaScriptEnabled: on })).newPage(); await p.goto('file://' + HTML); assert.equal(await p.locator('noscript p').isVisible(), !on); }
  } finally { await browser.close(); }
});
