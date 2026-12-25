// v0.2.49: a balance before and one after each transaction, in two columns. All data here is made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./load-core');
const BFB = loadCore();
const LINES = ['2026-09-01,SHOP A,20.00,500.00,480.00', '2026-09-02,CUSTOMER B,120.00,480.00,600.00', '2026-09-05,CAFE C,15.50,600.00,584.50', '2026-09-08,RENT X,200.00,584.50,384.50', '2026-09-09,CUSTOMER D,75.25,384.50,459.75'];
const run = (head, lines, o) => BFB.convert([`Date,Description,Amount,${head}`, ...lines].join('\n'), Object.assign({ currency: 'USD' }, o));
const asked = (head, lines, isOut) => { // answers the question on the page honestly
  const r = run(head, lines); assert.ok(r.meta.signs && r.meta.signs.line, 'the page asks');
  return run(head, lines, { oldestOut: { [r.meta.signs.key]: isOut.includes(r.meta.signs.line.desc) } });
};
const amounts = r => JSON.parse(JSON.stringify(r.transactions.map(t => t.amount)));
const WANT = [-2000, 12000, -1550, -20000, 7525];

test('no signs: the two balances of a line give its sign, in either order of lines and columns', () => {
  for (const head of ['Balance Before,Balance After', 'Saldo anterior,Saldo posterior', 'Balance 1,Balance 2']) {
    const out = ['SHOP A', 'CAFE C', 'RENT X'], a = asked(head, LINES, out), b = asked(head, LINES.slice().reverse(), out);
    assert.deepEqual(amounts(a), WANT); assert.deepEqual(amounts(b), WANT.slice().reverse());
    for (const r of [a, b]) { assert.equal(r.meta.endingBalance, 45975); }
  }
  const swapped = LINES.map(l => { const c = l.split(','); return [c[0], c[1], c[2], c[4], c[3]].join(','); });
  assert.deepEqual(amounts(asked('Balance After,Balance Before', swapped, ['SHOP A', 'CAFE C', 'RENT X'])), WANT);
});

test('a card with two balances: one line is asked, and the answer turns every line', () => {
  const card = ['2026-09-01,SHOP A,20.00,500.00,520.00', '2026-09-03,PAYMENT THANK YOU,300.00,520.00,220.00', '2026-09-04,CAFE C,15.50,220.00,235.50', '2026-09-06,REFUND SHOP A,20.00,235.50,215.50'];
  const r = run('Previous Balance,New Balance', card);
  assert.equal(r.meta.signs.kind, 'up');
  const o = { oldestOut: { [r.meta.signs.key]: r.meta.signs.line.desc === 'SHOP A' || r.meta.signs.line.desc === 'CAFE C' } };
  assert.deepEqual(amounts(run('Previous Balance,New Balance', card, o)), [-2000, 30000, -1550, 2000]);
});

test('a card whose shops look like a salary or a refund is asked about, with and without signs', () => {
  const card = ['2026-09-01,SALARY GUIDE BOOKS,20.00,500.00,520.00', '2026-09-03,PURCHASE ADJUSTMENT,300.00,520.00,220.00', '2026-09-04,DIVIDEND CAFE,15.50,220.00,235.50', '2026-09-06,REFUND PROTECTION PLAN,20.00,235.50,255.50'];
  for (const head of ['Owed before,Owed after', 'Balance Before,Balance After']) {
    assert.deepEqual(amounts(asked(head, card, ['SALARY GUIDE BOOKS', 'DIVIDEND CAFE', 'REFUND PROTECTION PLAN'])), [-2000, 30000, -1550, -2000]);
    const turned = run(head, card.map(l => l.replace(',300.00,', ',-300.00,'))); assert.ok(turned.meta.signs && turned.meta.signs.line);
  }
});

test('the text download of ABN AMRO is an account: nothing is asked', () => {
  const r = BFB.convert('000000000\tEUR\t20260803\t1502,88\t1466,18\t20260803\t-36,70\tBakkerij Voorbeeld\n000000000\tEUR\t20260812\t1466,18\t1377,18\t20260812\t-89,00\tEnergiehuis Voorbeeld\n000000000\tEUR\t20260821\t1377,18\t3252,43\t20260821\t1875,25\tOverboeking Voorbeeld\n', { currency: 'EUR' });
  assert.deepEqual(amounts(r), [-3670, -8900, 187525]); assert.equal(r.meta.endingBalance, 325243); assert.ok(!r.meta.signs || !r.meta.signs.line);
});

test('a fee and a total are not two balances', () => {
  const r = BFB.convert('Date,Description,Amount,Fee,Total\n2026-09-01,SHOP A,-20.00,1.00,-19.00\n2026-09-02,CUSTOMER B,120.00,1.00,121.00\n2026-09-05,CAFE C,-15.50,1.00,-14.50\n', { currency: 'USD' });
  assert.deepEqual(amounts(r), [-2000, 12000, -1550]); assert.notEqual(r.meta.endingBalance, -1450);
});

test('a refund with a minus is asked about', () => {
  const r = BFB.convert('Date,Description,Amount\n2026-09-01,REFUND SHOP A,-20.00\n2026-09-02,SALARY GUIDE BOOKS,120.00\n2026-09-05,DIVIDEND CAFE,15.50\n', { currency: 'USD' });
  assert.ok(r.meta.signs && r.meta.signs.line);
});

test('a DATEV booking batch stops and says what it is', () => {
  assert.throws(() => BFB.convert('"EXTF";700;21;"Buchungsstapel";13;20260901093000000\nUmsatz (ohne Soll/Haben-Kz);Soll/Haben-Kennzeichen;Konto;Belegdatum;Buchungstext\n119,00;H;1200;0408;Material\n', { currency: 'EUR' }), /DATEV/);
});

let chromium = null;
try { ({ chromium } = require('playwright')); } catch { /* skip */ }
test('the page shows that message', { skip: !chromium && 'playwright is not installed' }, async () => {
  const b = await chromium.launch(), p = await b.newPage();
  await p.goto(require('url').pathToFileURL(require('path').join(__dirname, '..', 'bankfile-bridge-free.html')).href);
  await p.setInputFiles('#file', { name: 'x.csv', mimeType: 'text/csv', buffer: Buffer.from('"EXTF";700;21;"Buchungsstapel";13;20260901093000000\nUmsatz (ohne Soll/Haben-Kz);Soll/Haben-Kennzeichen;Konto;Belegdatum;Buchungstext\n119,00;H;1200;0408;Material\n') });
  await p.waitForFunction(() => /DATEV/.test(document.querySelector('#error').textContent), null, { timeout: 10000 });
  await b.close();
});
