'use strict';
// A statement that writes the day first also writes its period day first: "01/04/2026 - 30/04/2026" is April.
// Before v0.2.25 the period was always read month first, so it was dropped, or gave the wrong year to dates
// written without one ("05/12"). All amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadPdfReader } = require('./load-core');

const it = (str, x, y, w) => ({ str, x, y, w: w || str.length * 5 });
const plain = v => JSON.parse(JSON.stringify(v));

test('PDF: a day-first period line gives the statement period (F. Operación | F. Valor)', () => {
  const p = [it('01/04/2026 - 30/04/2026', 40, 740),
    it('F. Operación', 40, 700), it('F. Valor', 120, 700), it('Concepto', 200, 700), it('Cargo', 375, 700), it('Abono', 445, 700),
    it('02/04/2026', 40, 688), it('03/04/2026', 120, 688), it('TEST-E01 Cobro', 200, 688), it('2.350,00', 430, 688),
    it('30/04/2026', 40, 676), it('30/04/2026', 120, 676), it('TEST-E10 Transferencia', 200, 676), it('800,00', 370, 676)];
  const r = loadPdfReader().extract([p], {});
  assert.equal(r.periodStartISO, '2026-04-01');
  assert.equal(r.periodEndISO, '2026-04-30');
});

test('PDF: dates without a year take it from a day-first period', () => {
  const p = [it('Statement period 01/12/2025 - 31/12/2025', 40, 740),
    it('Date', 40, 700), it('Description', 120, 700), it('Paid out', 375, 700), it('Paid in', 445, 700),
    it('05/12', 40, 688), it('TEST-U01 Shop', 120, 688), it('12.50', 375, 688),
    it('28/12', 40, 676), it('TEST-U02 Refund', 120, 676), it('4.00', 450, 676)];
  const r = loadPdfReader().extract([p], { currency: 'GBP' });
  assert.deepEqual(plain(r.rows.map(x => x.date)), ['2025-12-05', '2025-12-28']);
  assert.equal(r.periodStartISO, '2025-12-01');
  assert.equal(r.periodEndISO, '2025-12-31');
});

test('PDF: a day-first period with dots (01.04.2026 - 30.04.2026)', () => {
  const p = [it('Kontoauszug 01.04.2026 - 30.04.2026', 40, 740),
    it('Buchungstag', 40, 700), it('Verwendungszweck', 120, 700), it('Soll', 375, 700), it('Haben', 445, 700),
    it('02.04.2026', 40, 688), it('TEST-D01', 120, 688), it('2.350,00', 430, 688)];
  const r = loadPdfReader().extract([p], {});
  assert.equal(r.periodStartISO, '2026-04-01');
  assert.equal(r.periodEndISO, '2026-04-30');
});
