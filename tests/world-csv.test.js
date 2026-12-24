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
test('one heading for money in and out: the signs in the column count', () => {
  for (const h of ['Money In/Out', 'Paid Out / In', 'Debit/Credit', 'Withdrawals & Deposits', 'Soll/Haben', 'Cargo/Abono', 'Débit/Crédit Montant', 'Af/Bij', 'Deposits/(Withdrawals)']) {
    assert.deepEqual(amounts(run(`Date,Description,${h}\n2026-08-27,Shop,-85.12\n2026-08-28,Pay,1200\n2026-08-30,Cafe,-60\n`)), PAID, h);
    assert.deepEqual(amounts(run(`Date,Description,${h}\n2026-08-27,Shop,(85.12)\n2026-08-28,Pay,1200\n2026-08-30,Cafe,(60)\n`)), PAID, h);
  }
  // the same heading over the words that say which side it is
  assert.deepEqual(amounts(run('Date,Description,Amount,Debit/Credit\n2026-08-27,Shop,85.12,Debit\n2026-08-28,Pay,1200,Credit\n2026-08-30,Cafe,60,Debit\n')), PAID);
  // parentheses around money in, in the heading and in the lines; with minus signs instead, the page asks
  const turned = run('Date,Description,Debit/(Credit)\n2026-08-27,Shop,85.12\n2026-08-28,Pay,(1200)\n2026-08-30,Cafe,60\n');
  assert.deepEqual([amounts(turned), !!turned.meta.signs], [PAID, false]);
  assert.equal(run('Date,Description,Debit/(Credit)\n2026-08-27,Shop,85.12\n2026-08-28,Pay,-1200\n2026-08-30,Cafe,60\n').meta.signs.kind, 'one');
});
test('a column for one side that holds both', () => {
  for (const h of ['Money In', 'Credit', 'Haben']) assert.deepEqual(amounts(run(`Date,Description,${h}\n2026-08-27,Shop,-85.12\n2026-08-28,Pay,1200\n2026-08-30,Cafe,-60\n`)), PAID, h);
  const out = run('Date,Description,Withdrawals\n2026-08-27,Shop,-85.12\n2026-08-28,Pay,1200\n2026-08-30,Cafe,-60\n');
  assert.deepEqual([amounts(out), out.meta.signs.kind], [PAID, 'one']);
  const sums = run('Date,Description,Withdrawals,Balance\n2026-08-27,Shop,-85.12,914.88\n2026-08-28,Pay,1200,2114.88\n2026-08-30,Cafe,-60,2054.88\n'); // the balances settle it
  assert.deepEqual([amounts(sums), !!sums.meta.signs], [PAID, false]);
  assert.deepEqual(amounts(run('Date,Description,Paid out,Paid in\n2026-08-27,Shop,85.12,\n2026-08-28,Pay,,1200\n2026-08-30,Taken back,,-60\n')), PAID);
});
test('how many debits, a limit or a total is not an amount', () => {
  for (const h of ['No of Debits', 'NOOFDEBITS', 'Credit Count', 'Credit Limit', 'Debit Card No', 'Total Debits', 'Debits', 'Credits']) {
    const file = head => `Date,Description,${h},${head}\n2026-08-27,Shop,3,-85.12\n2026-08-28,Pay,3,1200.00\n2026-08-30,Cafe,3,-60.00\n`;
    assert.deepEqual(amounts(run(file('Amount'))), PAID, h);
    let got; try { got = amounts(run(file('Txn Val'))); } catch (e) { assert.match(e.message, /more than one column could be the amount/); got = amounts(run(file('Txn Val'), { mapping: { amount: 3, debit: -1, credit: -1 } })); }
    assert.deepEqual(got, PAID, h);
  }
  assert.deepEqual(amounts(run('Date,Description,Debits,Credits,FIELDAMOUN\n2026-08-27,Shop,2,1,-85.12\n2026-08-28,Pay,2,1,1200.00\n2026-08-30,Cafe,2,1,-60.00\n')), PAID);
});
test('a card whose Debit and Credit words go against the signs', () => {
  const r = run('Date,Description,Amount,Debit/Credit\n2026-08-27,Shop,85.12,Debit\n2026-08-28,Pay,-1200,Credit\n2026-08-30,Cafe,60,Debit\n');
  assert.deepEqual([amounts(r), !!r.meta.signs], [PAID, false]);
  assert.equal(run('date,title,amount\n2026-08-28,Loja,57.80\n2026-08-20,Pagamento recebido,-842.37\n2026-08-17,Posto,33.00\n').meta.signs.kind, 'flip');
});
test('"S A L D O", lines that are only authorised, and columns of zeros', () => {
  assert.deepEqual(amounts(run('Data;Histórico;Valor\n03/08/2026;Mercado;-89,90\n20/08/2026;Proventos;3100,00\n31/08/2026;S A L D O;3527,38\n')), [-8990, 310000]);
  assert.deepEqual(amounts(run('Data;Entrate;Uscite;Descrizione;Stato\n31/08/2026;;-19,90;Bar;Autorizzato\n28/08/2026;1720,00;;Bonifico;Contabilizzato\n26/08/2026;;-94,72;Super;Contabilizzato\n')), [172000, -9472]);
  assert.deepEqual(amounts(run('Kuupäev;Selgitus;Summa;Viide;Tasu\n27.08.2026;Shop;-85,12;1111;0,00\n28.08.2026;Pay;1200,00;2222;0,00\n30.08.2026;Cafe;-60,00;3333;0,00\n')), PAID);
});
test('a fee column beside money in and money out: taken off only if the balances do so', () => {
  const file = b => `Date,Description,Money In,Money Out,Fee,Balance\n2026-08-03,Shop,,-189.90,,2260.10\n2026-08-14,Cash,,-500.00,-10.00,${b[0]}\n2026-08-17,SMS fee,,,-0.35,${b[1]}\n2026-08-25,Pay,7800.00,,,${b[2]}\n`;
  assert.deepEqual(amounts(run(file(['1750.10', '1749.75', '9549.75']))), [-18990, -51000, -35, 780000]);
  const not = run(file(['1760.10', '1760.10', '9560.10']));
  assert.deepEqual(amounts(not), [-18990, -50000, 780000]);
  assert.match(not.warnings.join(' '), /fees are not in the converted amounts/);
});
test('"Cargo/Abono" with C and A, a summary above the table, and both-side columns beside the amount in the shop', () => {
  assert.deepEqual(amounts(run('Monto;Descripción;Fecha;Cargo/Abono\n85.12;Tienda;27/08/2026;C\n1200.00;Sueldo;28/08/2026;A\n60.00;Cafe;30/08/2026;C\n')), PAID);
  assert.equal(run('Date,Description,Amount,D/C\n2026-08-27,Shop,85.12,X\n2026-08-28,Pay,1200.00,Y\n2026-08-30,Cafe,60.00,X\n').meta.signs.kind, 'unsigned');
  assert.deepEqual(amounts(run('INITIAL_BALANCE;CREDITS;DEBITS;FINAL_BALANCE\n10,00;1.200,00;-145,12;1.064,88\n\nRELEASE_DATE;TYPE;REFERENCE_ID;TRANSACTION_NET_AMOUNT;PARTIAL_BALANCE\n27-08-2026;Tienda;100000001;-85,12;-75,12\n28-08-2026;Sueldo;100000002;1.200,00;1.124,88\n30-08-2026;Cafe;100000003;-60,00;1.064,88\n')), PAID);
  assert.deepEqual(amounts(run('Einkaufsdatum;Buchungstext;Betrag;Kurs;Belastung;Gutschrift\n27.08.2026;Shop;90.00;0.9458;85.12;\n28.08.2026;Zahlung;1200.00;;;1200.00\n30.08.2026;Cafe;60.00;;60.00;\n')), PAID);
});
test('"Net" that is the amount less the fee, and an amount column without a number in every line', () => {
  const r = run('Date,Description,Amount,Fee,Net\n2026-08-27,Refund,-85.12,0.00,-85.12\n2026-08-28,Sale,1250.00,50.00,1200.00\n2026-08-30,Payout,-60.00,0.00,-60.00\n');
  assert.deepEqual(amounts(r), PAID); assert.match(r.warnings.join(' '), /taken off the amounts, as the "Net" column does/);
  assert.deepEqual(amounts(run('Date,Details,Intl.Amount,Amount(in Rs)\n2026-08-27,Shop,0,-85.12\n2026-08-28,Pay,0,1200.00\n2026-08-30,Cafe,0.70 USD,-60.00\n')), PAID);
});
test('balances, a turnover and a deleted line are not transactions, and "Amount 1" beside "Amount 2" stops', () => {
  assert.deepEqual(amounts(run('Data;Addebiti;Accrediti;Descrizione\n01/08/2026;;486,10;SALDO INIZIALE\n27/08/2026;85,12;;SPESA\n28/08/2026;;1200,00;BONIFICO\n30/08/2026;60,00;;BAR\n31/08/2026;;1540,98;SALDO CONTABILE\n31/08/2026;;1540,98;SALDO DISPONIBILE\n')), PAID);
  assert.deepEqual(amounts(run('Dato;Tekst;Beløb;Saldo;Status\n27.08.2026;Butik;-85,12;914,88;Udført\n28.08.2026;Løn;1200,00;2114,88;Udført\n29.08.2026;Biograf;-240,00;;Slettet\n30.08.2026;Café;-60,00;2054,88;Udført\n')), PAID);
  assert.throws(() => run('Date,Description,Amount 1,Amount 2\n2026-08-27,A,-85.12,-15.38\n2026-08-28,B,1200.00,64.10\n'), /more than one column could be the amount/);
});
test('without known headings: "-" or "0" is an empty side, and a long number or one with leading zeros is not an amount', () => {
  assert.deepEqual(amounts(run('取引日,出金金額(円),入金金額(円),国,取引先,取引番号\n2026/08/27,85.12,-,-,ナミカゼ,00000000004\n2026/08/28,-,1200.00,-,モミジ,00000000002\n2026/08/30,60.00,-,-,コトリ,00000000001\n')), PAID);
  assert.deepEqual(amounts(run('Дата;Описание;Приход;Расход;\n27.08.26;Аренда;0;85,12;\n28.08.26;Зарплата;1200,00;0;\n30.08.26;Кафе;0;60,00;\n')).map(Math.abs), PAID.map(Math.abs));
});
test('a balance heading with other words in it is still a balance', () => {
  for (const h of ['Balance', 'Account Balance', 'Balance on account', 'Card balance', 'Available balance number', 'Running balance (account currency)', 'Saldo account', 'Account Name Balance'])
    assert.equal(run(`Date,Description,Amount,${h}\n2026-08-27,Shop,-85.12,914.88\n2026-08-28,Pay,1200.00,2114.88\n2026-08-30,Cafe,-60.00,2054.88\n`).transactions.map(t => t.balance).join(), "91488,211488,205488", h);
});
