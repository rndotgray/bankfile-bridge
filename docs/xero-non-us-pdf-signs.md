# Xero and a bank PDF from outside the US: money in and money out come out reversed

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

If Xero shows your salary as spent money and your shop payments as received, the signs were lost between the statement and the import. It can happen with statements that don't use "Withdrawals" and "Deposits", such as UK statements with "Paid out" and "Paid in", or statements that put one amount on each line with "CR" or "DR" after it.

This guide turns a text PDF statement into an OFX file. In OFX every amount carries its own sign (money out is negative), so Xero doesn't have to guess.

## Why the signs flip

A CSV made by copying a PDF into a spreadsheet usually keeps the numbers and drops what made them money in or money out: which column they were in, or the CR/DR after them. Xero then reads every amount as the same kind. Card statements are different again: many list purchases as positive numbers.

Guides by bookkeepers and posts on Xero Community say Xero expects money out as a negative amount in a CSV and has no setting to reverse the signs after import. We did not find this on Xero's own help pages.

## Steps (these need BankFile Bridge, which isn't available)

1. Check that the PDF has selectable text (you can highlight a word in it). Scans can't be read.
2. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the PDF in.
3. Under **Currency**, pick the currency of the account. The page starts with USD.
4. Check the **Preview**. Money in should be positive and money out negative. The statement's opening balance plus the net total should equal its closing balance. In the free version, this works only if the statement has 10 transactions or fewer.
5. If every sign is the wrong way round (common on credit cards), turn on **Flip signs**.
6. Under **Make a file for**, choose **Xero, Wave, GnuCash, others (.ofx)** and click **Download**. If no ending balance was read, the page asks for it first.
7. In Xero, open the bank account and import the statement file.

If you already imported the statement with the signs reversed, delete that import in Xero first. If you import the corrected file on top of it, every transaction will be there twice, once each way round.

## What we tested

We tested made-up statements, not real ones:

- A UK-style statement with "Paid out" and "Paid in" columns and dates like "02 Jul 26".
- A statement with one Amount column, "2,400.00 CR" and "86.40 DR", and a balance with "CR" after it.
- Two Spanish-style statements with decimal commas ("2.400,00"): one with "Cargo" and "Abono" columns, one with a single signed "Importe" column.
- A French-style statement with "Débit" and "Crédit" columns and an "Ancien solde" line, and a German-style one with "Soll" and "Haben".
- A Mexican-style statement with "Retiros" and "Depósitos" columns and decimal points ("2,400.00").
- A Brazilian-style statement with "Débito" and "Crédito", an Italian-style one with "Dare" and "Avere" and a "Saldo iniziale" line, and a Dutch-style one with "Af" and "Bij".

All of them came out with the right signs and the right closing balance in the OFX file. We have not imported these files into a Xero organisation ourselves.

## What doesn't work yet

- The PDF reader knows English column names, the Spanish "Fecha", "Concepto", "Cargo", "Abono", "Importe" and "Saldo" (from version 0.2.13) and, from version 0.2.15, "Retiros", "Depósitos" and common Portuguese, German, French, Italian and Dutch ones ("Débito", "Crédito", "Soll", "Haben", "Betrag", "Libellé", "Débit", "Crédit", "Montant", "Solde", "Descrizione", "Dare", "Avere", "Importo", "Omschrijving", "Af", "Bij", "Bedrag") and, from version 0.2.17, the Polish "Obciążenia", "Uznania", "Kwota" and "Opis operacji". A statement with other headings, such as the Swedish "Uttag / Insättning", is refused with "Could not find a transaction table". If your bank also offers a CSV download, use that instead: you can pick the columns by hand under **Columns (change if something was read wrong)**.
- A statement that marks money out only with a minus sign in a separate column has not been tested.

If your statement doesn't convert correctly in the free version, please open an issue saying which country and which part went wrong (no account numbers or real amounts, please).

For PDF statements in general, see [Your bank only gives PDF statements](pdf-only-bank-statement.md).

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.

_Last checked: December 24, 2026._
