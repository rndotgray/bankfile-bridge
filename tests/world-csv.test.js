// v0.2.47: CSV files of banks outside the US. A value date was taken for the amount, and files whose headings this page
// doesn't know got the balance, a reference number or the amount in another currency instead of the amount.
// All names, numbers and amounts are made up.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadCore } = require('./load-core');
const BFB = loadCore();
const run = (csv, opts) => BFB.convert(csv, Object.assign({ currency: 'EUR', dateColumn: 'posted' }, opts));
const amounts = r => Array.from(r.transactions, t => t.amount), days = r => Array.from(r.transactions, t => `${t.date.m}-${t.date.d}`);
const PAID = [-8512, 120000, -6000];

test('a "Value" column full of dates is not the amount', () => {
  for (const day of ['20260827', '27.08.2026', '2026-08-27'])
    assert.deepEqual(amounts(run(`Date;Value;Description;Debit;Credit;Balance\n27.08.2026;${day};Shop;85,12;;914,88\n28.08.2026;${day};Pay;;1.200,00;2.114,88\n30.08.2026;${day};Cafe;60,00;;2.054,88\n`)), PAID);
  assert.deepEqual(amounts(run('Date,Value,Description\n2026-08-27,-85.12,Shop\n2026-08-28,1200.00,Pay\n')), [-8512, 120000]); // still an amount
});
test('headings this page does not know: the sums show which column is the amount', () => {
  assert.deepEqual(amounts(run('Kuupäev;Selgitus;Jääk;Summa\n30.08.2026;Cafe;2.054,88;-60,00\n28.08.2026;Pay;2.114,88;1.200,00\n27.08.2026;Shop;914,88;-85,12\n')), [-6000, 120000, -8512]);
  // the balance is below zero and the amounts have the minus behind them
  assert.deepEqual(amounts(run('Kuupäev;Selgitus;Summa;Jääk\n27.08.2026;Shop;85,12 €-;-1 085,12 €\n28.08.2026;Pay;1 200,00 €;114,88 €\n30.08.2026;Cafe;60,00 €-;54,88 €\n')), PAID);
  // a second date and a running number are not amounts
  assert.deepEqual(amounts(run('1000;20260827;20260827;Shop;85,12;-\n1001;20260828;20260828;Pay;1200,00;+\n1002;20260830;20260830;Cafe;60,00;-\n')), PAID);
});
test('money out with a minus and money in without, in two columns without known headings', () => {
  for (const nil of ['', '0,00']) assert.deepEqual(amounts(run(`Kuupäev;Selgitus;Välja;Sisse;Viide\n27.08.2026;Shop;-85,12;${nil};100200\n28.08.2026;Pay;${nil};1.200,00;\n30.08.2026;Cafe;-60,00;${nil};\n`)), PAID);
});
test('several columns could be the amount and nothing shows which: no guess', () => {
  assert.throws(() => run('Kuupäev;Selgitus;Summa;Muu\n27.08.2026;Shop;85,12;91,93\n28.08.2026;Pay;1200,00;1296,00\n30.08.2026;Cafe;60,00;64,80\n'), /more than one column could be the amount \(columns 3, 4\)/);
});
test('the amount in another currency is not the amount of the account', () => {
  assert.throws(() => run('Datum;Popis;Objem;Original amount;Rate\n27.08.2026;Shop;-85,12;-91,93;1,0800\n28.08.2026;Pay;1200,00;1296,00;1,0800\n'), /more than one column could be the amount/);
  assert.deepEqual(amounts(run('Kuupäev;Selgitus;Summa;Original amount;Rate\n27.08.2026;Shop;-85,12;-91,93;1,0800\n28.08.2026;Pay;1200,00;1296,00;1,0800\n30.08.2026;Cafe;-60,00;-64,80;1,0800\n')), PAID);
  assert.deepEqual(amounts(run('Date,Description,Original Amount\n2026-08-27,Shop,-85.12\n')), [-8512]); // the only one
});
test('letters behind the amount, or in a column of their own', () => {
  for (const [out, inn] of [['D', 'C'], ['S', 'H'], ['Af', 'Bij'], ['DR', 'CR']]) {
    assert.deepEqual(amounts(run(`Datum;Text;Betrag\n27.08.2026;Shop;85,12 ${out}\n28.08.2026;Pay;1.200,00 ${inn}\n30.08.2026;Cafe;60,00 ${out}\n`)), PAID);
    assert.deepEqual(amounts(run(`Datum;Text;Betrag;Art\n27.08.2026;Shop;85,12;${out}\n28.08.2026;Pay;1.200,00;${inn}\n30.08.2026;Cafe;60,00;${out}\n`)), PAID);
  }
  assert.deepEqual(amounts(run('Date,Description,Amount\n27/08/2026,Shop,85.12 EUR Dr\n28/08/2026,Pay,"1,200.00 EUR Cr"\n')), [-8512, 120000]);
});
test('month names, and "marras" is November', () => {
  const D = l => days(run('Date;Description;Amount\n' + l.map(m => `15 ${m} 2026;Shop;-1,00\n`).join('')));
  assert.deepEqual(D(['lut', 'maj', 'paź', 'gru', 'des', 'iun', 'szept', 'Haz', 'Ara']), ['2-15', '5-15', '10-15', '12-15', '12-15', '6-15', '9-15', '6-15', '12-15']);
  assert.deepEqual(D(['maalis', 'marras', 'mars', 'juin', 'juil', 'août', 'März']), ['3-15', '11-15', '3-15', '6-15', '7-15', '8-15', '3-15']);
});
test('decimal commas do not hide the semicolon', () => {
  const r = run('Compte;0417\nType;CCP\nTenu en;euros\nSolde;1244,82\nAutre solde;8165,48\n\nDate;Libellé;Montant(EUROS)\n27/08/2026;SHOP;-85,12\n26/08/2026;PAY;1200,00\n');
  assert.deepEqual(amounts(r), [-8512, 120000]);
});
test('balance lines in other languages, and lines that are still waiting, are left out', () => {
  assert.deepEqual(amounts(run('HIST;1;20260827;1234,56;TRANSFER\nHIST;2;20260828;-45,10;PURCHASE\n0;CLOSE;20260830;1189,46;CLOSE BALANCE\n')), [123456, -4510]);
  assert.deepEqual(amounts(run('Datum;Text;Betrag;Saldo\n26.08.2026;Eindsaldo;;100,00\n26.08.2026;Shop;-1,00;100,00\n')), [-100]);
  assert.deepEqual(amounts(run('Dato;Tekst;Beløb;Saldo;Status\n27.08.2026;Shop in Town;-85,12;914,88;Udført\n28.08.2026;Pay August;1.200,00;2.114,88;Udført\n30.08.2026;Cafe Corner;-60,00;;Venter\n')), [-8512, 120000]);
});
