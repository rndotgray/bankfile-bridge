# BankFile Bridge (free version)

Convert bank and credit card statements (text PDF or CSV) into QBO, QFX, OFX and QuickBooks Online CSV files, in your browser, offline.

- One HTML file. Download it, open it in Chrome or Edge, drop in a statement.
- Nothing is uploaded. The page's Content-Security-Policy blocks network requests (`connect-src 'none'`). The page's one outside link, to the paid version, opens only if you click it.
- No account, no install.

## Free version and paid version

| | Free (this repository) | Paid ($39 once) |
|---|---|---|
| Transactions per file | 10 | Unlimited |
| PDF and CSV input | Yes | Yes |
| QBO, QFX, OFX, QuickBooks Online CSV | Yes | Yes |
| Combine several CSV statements of one account into one file | No (one file at a time) | Yes |
| Check the running balance column, and the opening and ending balances you enter | Yes | Yes |
| Updates | This repository | 1 year of free updates |

The free version lets you check that your own statement converts correctly before you buy.
Paid version: https://payhip.com/b/xcP1b (full refund if it doesn't read your statements correctly and you email us within 14 days of purchase).

## Try it in two minutes

1. Download `bankfile-bridge-free.html` (see [Download](#download)).
2. Open it in Chrome or Edge and click **Try a made-up sample**. It has the same data as `samples/checking-us.csv`.
3. The preview should show Transactions 5, From 2026-12-01, To 2026-12-16 and Ending balance 3853.43.
4. Choose your format and download. To check an import without touching your real books, import into a new test account or a sample company file.

`samples/` has six made-up statements in different layouts; the first three come with the QFX each one converts to. `samples/README.md` lists the expected results.

## Where it has been tested

| Checked | Not yet checked |
|---|---|
| Chrome and Edge on Windows: five published PDF samples, made-up CSV files and the page itself (v0.2.36) | Importing into Quicken (Windows or Mac) |
| QFX, QBO and OFX output read by the ofxtools parser | Importing into QuickBooks Desktop or Online |
| Synthetic CSV and text-PDF statements | Real statements from most banks |
| Firefox 153 on Linux: made-up sample, four PDF statements and a QFX download (v0.2.30) | Safari itself, Firefox on Windows or Mac |
| WebKit 2.52 on Linux, the browser engine that Safari is built on: the same files, with the same results (v0.2.30) | |
| Five text-PDF sample statements published by US banks and credit unions (fictional account holders), from 2002 to 2025: dates and amounts were right on all 62 lines (v0.2.39). In one, the ending balance, the last day of the period and some descriptions were wrong; v0.2.40 changes how these are read. Two statements cover two accounts each, and the page puts both accounts into one file | |

If you try it somewhere in the right-hand column, please open an issue saying what worked or what failed. Don't attach a real statement.

## Download

Download [bankfile-bridge-free.html](https://github.com/rndotgray/bankfile-bridge/blob/main/bankfile-bridge-free.html). On the file page, click the downward-arrow icon (Download raw file) in the upper-right corner. Open the downloaded .html file in Chrome or Edge. `SHA256SUMS.txt` lists its SHA-256 checksum and that of `import-checker.html`.

If you downloaded v0.2.25 or earlier (the version is at the bottom of the page), download it again. In those versions, settings from one file, such as "Flip signs", the account number and the ending balance, stayed on when you opened the next file, so the second file could get the wrong signs, account details or balance. Check any file you converted that way against the original statement. Since v0.2.26, each file starts from the default settings.

Up to v0.2.27, a file with "credit" or "card" anywhere in its name, such as `debit-credit.csv` or `credit-union-checking.csv`, was set to **Credit card** as the account type. If you converted a checking or savings account from a file with such a name, download the page again, convert the file again and check **Account type**.

Up to v0.2.30, a credit card file without "card" in its name, such as `activity.csv`, was treated as a checking account without a note. If your card's file lists purchases as positive amounts and you converted it that way, the signs are the wrong way round. Convert it again with **Account type** set to Credit card and **Flip signs** on. Since v0.2.31, the page points this out when the file has a "payment - thank you" line or a card number column.

Up to v0.2.33, a CSV with transactions in more than one currency was added up as if they were all in the same currency. Since v0.2.34, the page asks which currency to convert first. In the full version, combining files that are each in a different currency did the same up to v0.2.35.

In the full version up to v0.2.36, each combined file had its date order worked out on its own. If one file had a day above 12 and another didn't, 02/04 could be read as April 2 in one and February 4 in the other. If you combined such files, compare the dates with your statements.

In v0.2.36 only, if **Currency** was set to one without cents, such as JPY, and you then chose "Only USD" for a file with several currencies, the amounts were rounded to whole dollars. Download the page again and convert the file again.

Up to v0.2.40, the ending balance could be the one from the first transaction of the last day instead of the last one. This happened when a file with a balance column lists the newest transaction first and all its transactions are on one day, or when it lists the days newest first but the transactions within a day oldest first. The transactions themselves were right. If your file looks like this, compare the ending balance with your statement.

Up to v0.2.39, three things could go wrong in a PDF:

- If the ending balance in the summary differs from the balance on the last transaction line (for example, when pages are missing), the file got the one from the last line without a word. The page now asks which one to use.
- If a description wraps and one of its lines says only something like "CARD PURCHASE" or "REFUND", and the table has a single Amount column without signs, the lines after it could come out with the wrong sign.
- If the bank prints the first line of a description above the date and amount, that text went to the transaction before.

If your PDF looks like one of these, convert it again with the current version and compare it with your statement.

Up to v0.2.38, in a PDF whose first table stands under a heading such as "Withdrawals" and has one unsigned Amount column, the lines of that first table came out as money in. In a PDF whose sections are headed "Payments" and "Purchases" and where payments have a minus, payments and refunds came out as money out. If your PDF looks like this, convert it again with the current version and compare the signs with your statement.

From v0.2.34 to v0.2.37, if you turned on **Flip signs** for a CSV without column headings and then answered "Yes, money out", all the signs came out the wrong way round. Convert the file again with the current version.

Up to v0.2.37, a CSV without column headings that has money out and money in as two columns could come out with wrong signs or missing lines if some lines had no amount at all (such as a note), or if it had a check number column. Convert such a file again and compare the number of transactions and the total with your statement.

Up to v0.2.37, amounts in Hungarian forints or New Taiwan dollars lost their decimals, and Kuwaiti dinars and other currencies with three decimals were rounded to two. These currencies are not in the **Currency** menu, but since v0.2.34 the page offers any currency it finds in the file.

Up to v0.2.34, a column such as "balance_transaction_id" could be read as the balance, which put a wrong ending balance in the file, and lines with a payout status of "failed" were converted. If your CSV has such a column, convert it again.

Up to v0.2.32, some kinds of bank CSV could give wrong amounts. If you converted one of them, convert it again and compare the total with your statement:

- Files without a header row that have separate money-out and money-in columns: purchases became positive and deposits were left out.
- Files with unsigned amounts and "Debit" or "Credit" in another column, such as "Type of Transaction" or "Credit Debit Indicator": debits became positive.
- Files with a "Fee" column or lines marked pending or reverted: fees were ignored and those lines were converted.
- Files with a "Local Currency Amount" column beside debit and credit columns: debits became positive.

## Bank stopped offering QFX or QBO downloads?

Download the CSV (or text PDF) from your bank instead and convert it here. Step-by-step instructions for Quicken, including the "unable to verify the financial institution" error: [docs/quicken-bank-stopped-qfx.md](docs/quicken-bank-stopped-qfx.md)

## Check a bank CSV before you upload it

`import-checker.html` lists the lines of a bank CSV that QuickBooks Online or Xero are likely to reject or misread, and what to change. It runs offline like the converter and is free. It only checks the file; to make a clean file, use `bankfile-bridge-free.html`.

## Guides

- [U.S. Bank QFX won't import into Quicken ("unable to verify financial institution")](docs/us-bank-qfx-unable-to-verify.md)
- [QuickBooks Online won't accept your bank CSV: make a clean 3-column file](docs/quickbooks-online-csv-columns.md)
- [Your bank only gives PDF statements: get them into Quicken, QuickBooks or Xero](docs/pdf-only-bank-statement.md)
- [QuickBooks Online shows 01/01/1970 dates or "Error Importing" after a CSV upload](docs/quickbooks-online-csv-1970-dates.md)
- [Xero and a bank PDF from outside the US: money in and money out come out reversed](docs/xero-non-us-pdf-signs.md)
- [Xero bank statement CSV: dates come in with day and month swapped](docs/xero-csv-dates-swapped.md)
- [Which rows of your CSV will QuickBooks Online reject? A row-by-row check](docs/quickbooks-online-csv-rejected-rows.md)
- [QuickBooks Online shows the CSV preview but the import fails](docs/quickbooks-online-csv-preview-ok-import-fails.md)
- [Bank statements from Spain or Latin America in Xero or QuickBooks Online](docs/spanish-latin-american-bank-statements.md)
- [Polish bank statements in Xero or QuickBooks Online](docs/polish-bank-statements.md)

## Limits

- Scanned (image) PDFs and password-protected PDFs can't be read.
- Tested in current Chrome and Edge on Windows, and in Firefox on Linux. On a Mac, try the free version first.
- Statement layouts vary. If yours doesn't convert correctly, please open an issue describing the layout (don't attach a real statement).

## License

BankFile Bridge free version: free to use; redistribution of modified copies is not permitted.
Includes pdf.js (https://github.com/mozilla/pdf.js), Copyright Mozilla Foundation and contributors, under the Apache License 2.0. The full license text is at the end of the HTML file.
