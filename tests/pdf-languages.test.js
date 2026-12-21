'use strict';
// Column names in PDF statements: UK, CR/DR, Spanish, Latin American, Brazilian, French, German, Italian, Dutch and Polish are read;
// names not known yet (Swedish Uttag / Insättning) are refused with a clear message. All samples are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { HTML } = require('./load-core');

const PDFS = path.join(__dirname, 'fixtures', 'pdf');
let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip if missing */ }

const READ = ['05-uk-paid-out-in.pdf', '06-amount-cr-dr.pdf', '07-es-cargo-abono.pdf', '08-es-importe.pdf', '10-fr-debit-credit.pdf', '11-it-dare-avere.pdf', '12-mx-retiros-depositos.pdf', '14-nl-af-bij.pdf', '15-br-debito-credito.pdf', '16-pl-obciazenia-uznania.pdf'];

test('browser: ten PDF layouts give the same 4 transactions, signs and closing balance in the OFX', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch();
  try {
    let p = await b.newPage({ acceptDownloads: true });
    const errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto('file://' + HTML);
    for (const f of READ) {
      await p.setInputFiles('#file', path.join(PDFS, f));
      await p.waitForFunction(n => document.getElementById('fileInfo').textContent.startsWith(n), f);
      await p.waitForFunction(() => document.querySelectorAll('#preview tr').length > 1);
      assert.equal(await p.textContent('#error'), '', f);
      await p.selectOption('#format', 'ofx');
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#download')]);
      const t = fs.readFileSync(await dl.path(), 'utf8');
      assert.deepEqual(t.match(/<TRNAMT>[^\r\n<]*/g).map(s => s.slice(8)), ['2400.00', '-86.40', '-112.35', '15.00'], f);
      assert.match(t, /<BALAMT>3216.25/, f);
      assert.match(t, /<DTPOSTED>20260702/, f + ': day-first dates');
      if (f.startsWith('08')) assert.doesNotMatch(t, /Saldo anterior/i, 'the "Saldo anterior" line is not a transaction');
      if (f.startsWith('10')) assert.doesNotMatch(t, /Ancien solde/i, 'the "Ancien solde" line is not a transaction');
      if (f.startsWith('11')) assert.doesNotMatch(t, /Saldo iniziale/i, 'the "Saldo iniziale" line is not a transaction');
      if (f.startsWith('16')) assert.doesNotMatch(t, /Saldo pocz/i, 'the "Saldo poczatkowe" line is not a transaction');
    }
    // German (Datum / Verwendungszweck / Soll / Haben / Saldo, dd.mm.yyyy), on a new page: Chromium stops downloads after 10 on the same page
    await p.close();
    p = await b.newPage({ acceptDownloads: true });
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto('file://' + HTML);
    await p.setInputFiles('#file', path.join(PDFS, '09-de-soll-haben.pdf'));
    await p.waitForFunction(() => /^09-de/.test(document.getElementById('fileInfo').textContent));
    await p.waitForFunction(() => document.querySelectorAll('#preview tr').length > 1);
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#download')]);
    assert.deepEqual(fs.readFileSync(await dl.path(), 'utf8').match(/<TRNAMT>[^\r\n<]*/g).map(s => s.slice(8)), ['2400.00', '-86.40']);
    // Swedish is not read yet
    await p.setInputFiles('#file', path.join(PDFS, '22-sv-uttag-insattning.pdf'));
    await p.waitForFunction(() => /Could not find a transaction table/.test(document.getElementById('error').textContent));
    const err = await p.textContent('#error');
    assert.match(err, /Dare, Avere, Af, Bij, Obciążenia, Uznania\)\. Other column names are not recognized yet\..*CSV download/);
    assert.doesNotMatch(err, /scanned/i);
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});


// Month-name dates (Italian LUG and luglio, French juil., JUIL and juillet, German "2. Juli 2026").
// A new page, not the one above: Chromium stops downloads after 10 on the same page
test('browser: PDFs with month-name dates (Italian, French, German) give the same 4 transactions and dates in the OFX', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ acceptDownloads: true });
    const errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    await p.goto('file://' + HTML);
    for (const f of ['17-it-month-names.pdf', '18-fr-month-names.pdf', '19-de-month-names.pdf', '20-date-touching.pdf', '21-date-touching-month.pdf']) {
      await p.setInputFiles('#file', path.join(PDFS, f));
      await p.waitForFunction(n => document.getElementById('fileInfo').textContent.startsWith(n), f);
      await p.waitForFunction(() => document.querySelectorAll('#preview tr').length > 1);
      assert.equal(await p.textContent('#error'), '', f);
      await p.selectOption('#format', 'ofx');
      const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#download')]);
      const t = fs.readFileSync(await dl.path(), 'utf8');
      assert.deepEqual(t.match(/<TRNAMT>[^\r\n<]*/g).map(s => s.slice(8)), ['2400.00', '-86.40', '-112.35', '15.00'], f);
      assert.deepEqual(t.match(/<DTPOSTED>\d{8}/g).map(s => s.slice(10)), ['20260702', '20260705', '20260712', '20260720'], f);
      assert.match(t, /<BALAMT>3216.25/, f);
      if (f.startsWith('2')) assert.deepEqual(t.match(/<NAME>[^\r\n<]*/g).map(s => s.slice(6)), ['PAYROLL EXAMPLE CO', '07/04 CARD PURCHASE SHOP 118', 'ELECTRIC', 'REFUND SHOP'], f + ': the date stays out of the description');
    }
    assert.deepEqual(errors, []);
  } finally { await b.close(); }
});

// The date and description in one string
test('touching dates: the date is split off only from strings that start in the Date column', () => {
  const { loadPdfReader } = require('./load-core');
  const P = loadPdfReader();
  const it = (str, x, y, w) => ({ str, x, y, w });
  const page = [it('Date', 40, 700, 20), it('Description', 95, 700, 50), it('Withdrawals', 340, 700, 50), it('Deposits', 430, 700, 40), it('Balance', 520, 700, 40),
    it('07/02/2026 PAYROLL EXAMPLE CO', 40, 680, 140), it('2,400.00', 430, 680, 40), it('3,400.00', 520, 680, 40),
    it('07/05/2026', 40, 664, 45), it('07/04 CARD PURCHASE SHOP 118', 95, 664, 130), it('86.40', 360, 664, 30), it('3,313.60', 520, 664, 40),
    it('05 Jul 2026ELECTRIC', 40, 648, 90), it('112.35', 360, 648, 30), it('3,201.25', 520, 648, 40),
    it('12 Main St BRANCH', 40, 632, 120), it('15.00', 440, 632, 30), it('3,216.25', 520, 632, 40)];
  const r = P.extract([page], { dateOrder: 'auto' });
  assert.deepEqual(JSON.parse(JSON.stringify(r.rows.map(x => [x.date, x.desc]))),
    [['2026-07-02', 'PAYROLL EXAMPLE CO'], ['2026-07-05', '07/04 CARD PURCHASE SHOP 118'], ['2026-07-05', 'ELECTRIC']]);
  assert.ok(!r.warnings.some(w => /Main/.test(w)), '"12 Main" is not read as a date');
});
test('touching headings: two headings stay separate columns; one heading split in two is joined back', () => {
  const { loadPdfReader } = require('./load-core');
  const P = loadPdfReader();
  const it = (str, x, w) => ({ str, x, y: 700, w });
  const strs = items => JSON.parse(JSON.stringify(P.groupLines(items)[0].items.map(i => i.str)));
  assert.deepEqual(strs([it('Buchungstag', 40, 57.5), it('Verwendungszweck', 95, 80), it('Soll', 360, 18)]), ['Buchungstag', 'Verwendungszweck', 'Soll']);
  assert.deepEqual(strs([it('Date', 40, 20), it(' posted', 60, 30)]), ['Date posted'], 'pieces of one heading are joined');
  assert.deepEqual(strs([it('SAN JOSE C', 95, 50), it('A', 145, 6)]), ['SAN JOSE CA'], 'other text is joined as before');
});

test('browser: a PDF whose "Buchungstag" heading touches the next heading is read', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ acceptDownloads: true });
    await p.goto('file://' + HTML);
    await p.setInputFiles('#file', path.join(PDFS, '13-de-buchungstag.pdf'));
    await p.waitForFunction(() => document.querySelectorAll('#preview tr').length > 1);
    await p.selectOption('#format', 'ofx');
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#download')]);
    const t = fs.readFileSync(await dl.path(), 'utf8');
    assert.deepEqual(t.match(/<TRNAMT>[^\r\n<]*/g).map(s => s.slice(8)), ['2400.00', '-86.40']);
    assert.match(t, /<NAME>GEHALT BEISPIEL GMBH/);
  } finally { await b.close(); }
});
