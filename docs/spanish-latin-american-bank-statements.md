# Bank statements from Spain or Latin America in Xero or QuickBooks Online

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

Statements from Spanish-speaking banks often trip up Xero and QuickBooks Online in the same few ways. The amounts come out a thousand times too small or are refused. July 2 turns into February 7. Every transaction comes out as money in, or as money out. This guide turns the bank's CSV or text PDF into a file with plain dates, plain amounts and the right signs.

## What goes wrong

- **Decimal commas.** Banks in Spain write `2.400,00` for two thousand four hundred. Software that expects a decimal point reads it as 2.4, or rejects the row. Banks in Mexico usually write `2,400.00`, so the same column name can mean different number formats.
- **Day-first dates.** `02/07/2026` is July 2 in Spain and Latin America. Xero and QuickBooks Online can read it as February 7 when they expect month first. A date after the 12th (`15/07/2026`) is then refused.
- **Money out and money in in separate columns.** "Cargo" and "Abono", or "Retiros" and "Depósitos", say which way the money went. QuickBooks Online and Xero need one amount per row with money out as a negative number, so the column has to become the sign.
- **Spanish column names.** "Fecha", "Concepto" and "Importe" are not the headings an import screen looks for, so you end up mapping the columns by hand.

## Steps (these need BankFile Bridge, which isn't available)

1. Download the statement from your bank as CSV if you can. A PDF works too if it has selectable text (you can highlight a word in it). Scans can't be read.
2. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the file in.
3. Under **Currency**, pick your currency (MXN, COP, CLP, ARS, PEN, BRL and EUR are in the list).
4. Check the **Preview**. Dates should be the right day and month, money in positive and money out negative. If the page asks what a date such as 03/04/2026 means, pick the answer that matches your statement. The download stays off until you do. If the dates are the wrong way round, set **Dates in the file are** to day/month/year.
5. Under **Make a file for**, choose one of these and click **Download**:
   - **Xero, Wave, GnuCash, others (.ofx)** for Xero. If no ending balance was read, the page asks for it first. In Xero, open the bank account and import the statement file.
   - **QuickBooks Online (3-column .csv)** for QuickBooks Online. The new file writes dates day first (DD/MM/YYYY) when your bank does, so pick DD/MM/YYYY when you map the columns. See [QuickBooks Online shows 01/01/1970 dates](quickbooks-online-csv-1970-dates.md) if the dates still come out wrong.

The new file has one header row, the same date format on every row, decimal points, and money out as negative amounts.

## Column names the page reads

| What the column holds | In a CSV | In a PDF |
|---|---|---|
| Date | Fecha, Fecha operación, Fecha valor, Data | Fecha, Fecha operación, Fecha valor, Data |
| Description | Concepto, Descripción, Detalle, Histórico | Concepto, Descripción, Movimiento, Histórico |
| Money out | Cargo, Cargos, Debe, Retiros, Débito | Cargo, Cargos, Retiros, Débito |
| Money in | Abono, Abonos, Haber, Depósitos, Crédito | Abono, Abonos, Depósitos, Crédito |
| One signed amount | Importe, Monto, Valor | Importe, Monto, Valor |
| Balance | Saldo | Saldo |

In a PDF, lines such as "Saldo anterior" and "Suma y sigue" are not treated as transactions.

When the date heading is in Spanish or Portuguese, or the currency is a Latin American one, dates that could be read either way (02/07/2026) are read day first. The page still asks you, and holds the download, when the file alone can't tell.

## What we tested

We tested made-up statements, not real ones:

- A Spanish-style CSV with `Fecha;Concepto;Importe;Saldo`, semicolons and decimal commas.
- Mexican-style CSVs with "Cargo" and "Abono", with "Retiros" and "Depósitos", and with one "Monto" column, all with decimal points.
- A Brazilian-style CSV with "Data", "Histórico", "Débito" and "Crédito".
- Spanish-style PDFs with "Cargo" and "Abono" and with one "Importe" column, a Mexican-style PDF with "Retiros" and "Depósitos", and a Brazilian-style PDF with "Débito" and "Crédito".

All of them came out with the right dates and signs, and the PDFs with the right closing balance. We have not imported these files into a Xero organisation or a QuickBooks Online company ourselves.

## What doesn't work yet

- PDFs with headings we don't know are refused with "Could not find a transaction table". Use the bank's CSV download instead.
- A CSV with headings we don't know stops with "Could not find a date column". Open **Columns (change if something was read wrong)** and pick the date, description and amount columns by hand.

If your statement doesn't convert correctly in the free version, please open an issue saying which country and which part went wrong (no account numbers or real amounts, please).

For statements from other countries where the signs come out reversed, see [Xero and a bank PDF from outside the US](xero-non-us-pdf-signs.md).

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.

_Last checked: December 24, 2026._
