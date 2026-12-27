# Polish bank statements in Xero or QuickBooks Online

> **BankFile Bridge can't be downloaded.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

A statement from a Polish bank usually has four things an import screen doesn't expect: Polish column names, dates like `02.07.2026`, amounts like `2 400,00`, and often a CSV saved in Windows-1250 instead of UTF-8. This guide turns the bank's CSV or text PDF into a file Xero or QuickBooks Online can read.

## What goes wrong

- **Column names.** "Data operacji", "Opis operacji", "Kwota", "Obciążenia" and "Uznania" are not headings the import screens look for, so you end up mapping the columns by hand.
- **Amounts with a space and a comma.** `2 400,00` is two thousand four hundred. Software that expects `2400.00` reads it wrong or rejects the row.
- **Money out and money in in separate columns.** "Obciążenia" (money out) and "Uznania" (money in) say which way the money went. Xero and QuickBooks Online need one amount per row with money out as a negative number.
- **Garbled letters.** A CSV saved in Windows-1250 opened as if it were Windows-1252 turns "KARTĄ" into "KART¥" and "Tytuł" into "Tytu³".

## Steps (these need BankFile Bridge, which isn't available)

1. Download the statement from your bank as CSV if you can. A PDF works too if it has selectable text (you can highlight a word in it). Scans can't be read.
2. Open `bankfile-bridge-free.html` in Chrome or Edge and drop the file in.
3. Under **Currency**, pick PLN.
4. Check the **Preview**. Dates should be the right day and month, Polish letters should look right, money in positive and money out negative. If the CSV has both an operation date and a booking date, the booking date is used; change it under **If there are two dates, use**.
5. Under **Make a file for**, choose one of these and click **Download**:
   - **Xero, Wave, GnuCash, others (.ofx)** for Xero. If no ending balance was read, the page asks for it first. In Xero, open the bank account and import the statement file.
   - **QuickBooks Online (3-column .csv)** for QuickBooks Online. The new file writes dates day first (DD/MM/YYYY), so pick DD/MM/YYYY when you map the columns.

The new file has one header row, the same date format on every row, decimal points, and money out as negative amounts.

## Column names the page reads

| What the column holds | Names |
|---|---|
| Date | Data operacji, Data transakcji, Data księgowania |
| Description | Opis operacji, Opis transakcji, Opis |
| Memo (CSV only) | Tytuł |
| Money out | Obciążenia, Obciążenie |
| Money in | Uznania, Uznanie |
| One signed amount | Kwota (also Kwota operacji in a CSV) |
| Balance | Saldo, Saldo po operacji |
| Currency (CSV only) | Waluta |

Headings that start with `#` (`#Data operacji`) are read the same way. In a PDF, lines such as "Saldo początkowe" and "Saldo końcowe" are not treated as transactions.

## What we tested

We tested made-up statements, not real ones:

- A CSV with `Data operacji;Data księgowania;Opis operacji;Tytuł;Kwota;Waluta;Saldo po operacji`, semicolons and `2 400,00` amounts, in UTF-8, in Windows-1250, and with `#` before each heading.
- A CSV with `Data;Opis;Obciążenia;Uznania;Saldo`.
- A PDF with "Data operacji", "Opis operacji", "Obciazenia", "Uznania" and "Saldo", and a "Saldo poczatkowe" line.

All of them came out with the right dates and signs, and the PDF with the right closing balance. We have not imported these files into a Xero organisation or a QuickBooks Online company ourselves.

## What doesn't work yet

- PDFs with headings we don't know are refused with "Could not find a transaction table". Use the bank's CSV download instead.
- A CSV with headings we don't know stops with "Could not find a date column". Open **Columns (change if something was read wrong)** and pick the date, description and amount columns by hand.

If your statement doesn't convert correctly in the free version, please open an issue saying which bank format and which part went wrong (no account numbers or real amounts, please).

## Notes

- The page has no code that uploads your statement, and its Content-Security-Policy blocks background network requests.
- The free version converts the first 10 transactions of each file.

_Last checked: December 24, 2026._
