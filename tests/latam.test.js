// Made-up Latin American CSV statements: column names Monto, Retiros, Depósitos, Cargo, Abono,
// day-first dates under a Spanish heading, and the new currencies in the list.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { loadCore, HTML } = require('./load-core');

const BFB = loadCore();
const F = path.join(__dirname, 'fixtures', 'latam');
const conv = (name, opts) => BFB.convert(fs.readFileSync(path.join(F, name), 'utf8'), opts);
const rows = r => JSON.parse(JSON.stringify(r.transactions.map(t => [t.date.y, t.date.m, t.date.d, t.amount])));

test('Monto: one signed column, dates read day first because the heading is Fecha', () => {
  const r = conv('mx-monto.csv');
  assert.deepEqual(rows(r), [[2026, 7, 2, 2400000], [2026, 7, 3, -86400]]);
  assert.match(r.warnings.join(' '), /day\/month\/year/);
});

test('Retiros and Depósitos columns, thousands with commas inside quotes', () => {
  const r = conv('mx-retiros.csv');
  assert.deepEqual(rows(r), [[2026, 7, 2, 2400000], [2026, 7, 3, -86400]]);
});

test('Cargo and Abono columns, one day above 12 settles the order', () => {
  const r = conv('mx-cargo-abono.csv');
  assert.deepEqual(rows(r), [[2026, 7, 2, 2400000], [2026, 7, 3, -86400], [2026, 7, 15, -102315]]);
  assert.equal(r.warnings.length, 0);
});

test('An English Date heading still reads month first when nothing else says otherwise', () => {
  const r = BFB.convert('Date,Description,Amount\n07/02/2026,PAYROLL,2400.00\n07/03/2026,POWER,-86.40\n', {});
  assert.deepEqual(rows(r), [[2026, 7, 2, 240000], [2026, 7, 3, -8640]]);
});

test('MXN in the currency choice reads ambiguous dates day first, and the list offers six Latin American currencies', () => {
  const r = BFB.convert('Date,Description,Amount\n07/02/2026,NOMINA,2400.00\n', { currency: 'MXN' });
  assert.deepEqual(rows(r), [[2026, 2, 7, 240000]]);
  const html = fs.readFileSync(HTML, 'utf8');
  for (const c of ['MXN', 'COP', 'CLP', 'ARS', 'PEN', 'BRL']) assert.ok(html.includes(`<option>${c}</option>`), c);
});

test('Brazilian Portuguese: Data, Histórico, Débito, Crédito, read day first', () => {
  const r = conv('br-debito-credito.csv');
  assert.deepEqual(rows(r), [[2026, 7, 2, 240000], [2026, 7, 5, -8640]]);
  assert.equal(JSON.parse(JSON.stringify(r.transactions))[1].desc, 'LOJA 118');
});

test('Italian: Data operazione, Descrizione, Dare, Avere with decimal commas', () => {
  const r = conv('it-dare-avere.csv');
  assert.deepEqual(rows(r), [[2026, 7, 2, 240000], [2026, 7, 5, -8640]]);
});

test('Dutch: Af and Bij columns, and one "Af Bij" column that says the direction (amounts unsigned)', () => {
  assert.deepEqual(rows(conv('nl-af-bij.csv')), [[2026, 7, 2, 240000], [2026, 7, 5, -8640]]);
  const r = conv('nl-af-bij-column.csv');
  assert.deepEqual(rows(r), [[2026, 7, 2, 240000], [2026, 7, 5, -8640], [2026, 7, 12, -11235]]);
  assert.deepEqual(JSON.parse(JSON.stringify(r.transactions.map(t => [t.desc, t.memo]))),
    [['SALARIS VOORBEELD BV', 'Loon juli'], ['WINKEL 118', 'Pasvolgnr 001'], ['ENERGIE VOORBEELD', 'Termijn juli']]);
});

test('Portuguese month names in dates: FEV, MAI, OUT, DEZ and written out (5 de março de 2026)', () => {
  const r = BFB.convert('Data,Histórico,Valor\n05-FEV-2026,A,-1.00\n05 MAI 2026,B,-2.00\n05/out/2026,C,-3.00\n05-DEZ-2026,D,-4.00\n5 de março de 2026,E,-5.00\n5 de outubro de 2026,F,-6.00\n', {});
  assert.deepEqual(rows(r), [[2026, 2, 5, -100], [2026, 5, 5, -200], [2026, 10, 5, -300], [2026, 12, 5, -400], [2026, 3, 5, -500], [2026, 10, 5, -600]]);
  assert.equal(r.skipped.length, 0);
});

test('Portuguese month names in PDF dates', () => {
  const P = require('./load-core').loadPdfReader();
  const end = { y: 2026, m: 12, d: 31 };
  assert.deepEqual(['05 FEV', '05-OUT-2026', '5 de março de 2026', '05 DEZ 2026', '05 MAI'].map(s => P.readDate(s, 'DMY', end)),
    ['2026-02-05', '2026-10-05', '2026-03-05', '2026-12-05', '2026-05-05']);
});

test('Italian, Dutch, French and German month names in CSV and PDF dates, with or without accents', () => {
  const P = require('./load-core').loadPdfReader();
  const end = { y: 2026, m: 12, d: 31 };
  const cases = [['05-GEN-2026', 1], ['05 MAG 2026', 5], ['05-GIU-2026', 6], ['05-LUG-2026', 7], ['5 ottobre 2026', 10],
    ['05-MRT-2026', 3], ['5 maart 2026', 3], ['05 MEI 2026', 5], ['05-OKT-2026', 10],
    ['05 FÉVR 2026', 2], ['5 février 2026', 2], ['05-JUIN-2026', 6], ['05-JUIL-2026', 7], ['5 août 2026', 8], ['5 décembre 2026', 12],
    ['05-Mar-2026', 3], ['05 Jun 2026', 6], ['05 März 2026', 3], ['5. Januar 2026', 1], ['5. Dezember 2026', 12]];
  for (const [s, m] of cases) {
    const r = BFB.convert(`Date,Description,Amount\n${s},A,-1.00\n15/12/2026,B,2.00\n`, {});
    assert.deepEqual(rows(r)[0], [2026, m, 5, -100], s);
    assert.equal(P.readDate(s, 'DMY', end), `2026-${String(m).padStart(2, '0')}-05`, 'pdf ' + s);
  }
});
