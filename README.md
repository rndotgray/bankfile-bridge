# BankFile Bridge (free version)

> **If you already have a copy of BankFile Bridge, please stop using it for now, and [check any file you imported](#if-you-imported-a-file-it-made).**
>
> In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. It could also put transactions from several accounts into one file. This affects v0.2.49 and earlier versions, free and paid. We've stopped both downloads while we work on it.
>
> The files we know about have amounts in cents (they can come out 100 times too large), dates that start with a two-digit year such as 26-03-02, more than one account in one file, or a currency other than US dollars. There may be others.

Turn a bank CSV into a file for your accounting software, and compare the dates and amounts with your statement before you save it. Nothing is uploaded.

It makes QBO, QFX, OFX and QuickBooks Online CSV files, and also reads some text PDF statements.

- One HTML file that you open in Chrome or Edge.
- Nothing is uploaded. The page's Content-Security-Policy blocks network requests (`connect-src 'none'`). The page's one outside link, to the paid version, opens only if you click it.
- No account, no install.
- Free for the first 10 transactions of each file, so you can check how the dates, amounts and signs of those lines come out for your own statement. The paid version isn't on sale right now. If you already bought it, the refund terms in your receipt haven't changed.

## If you imported a file it made

A wrong file can look normal in your accounting software. Open your statement on your bank's website, put it next to the imported transactions, and check these in order:

1. **Account.** All the transactions belong to the account you imported them into.
2. **Number of transactions.** Count them in the statement and in your software. If the numbers differ, look for a missing line, a line that is there twice, or a total or balance that became a transaction.
3. **Amounts.** Compare the largest one and a few small ones. An amount can be 100 times too large. Checking a few amounts can show you a problem, but it can't rule one out. Compare every transaction you imported.
4. **Money in and money out.** Purchases should be money out. Card payments and refunds should be money in on the card account.
5. **Dates.** Check the year first. Then compare several transactions dated the 1st to the 12th: their day and month can be swapped and still look like normal dates.
6. **Currency.** It's the currency of your account.
7. **Ending balance.** It matches the statement on the same day. A matching balance doesn't prove that the dates are right.

If something is wrong, back up your books before you change anything. If the transactions are reconciled or in a closed period, or if you used the numbers for a tax return, talk to your bookkeeper or tax preparer first. Then remove the wrong import and enter the transactions again from the statement, or import a file you downloaded directly from your bank.

## Download

There is no download right now. This page will say so when there is one again.

What earlier versions could get wrong, and what to check: [older versions](docs/older-versions.md).

`SHA256SUMS.txt` lists the SHA-256 checksum of `import-checker.html`. `samples/` has six made-up statements in different layouts.

## Which format to choose

| Your software | Under "Make a file for", choose | Then import it |
|---|---|---|
| QuickBooks Online | QuickBooks Online (3-column .csv) | On the bank transactions page, choose Upload from file (the menu name varies by version) |
| QuickBooks Desktop | QuickBooks Desktop (.qbo Web Connect) | File > Utilities > Import > Web Connect Files |
| Quicken | Quicken (.qfx) | File > File Import > Web Connect (.QFX) File |
| Xero, Wave, GnuCash and others | Xero, Wave, GnuCash, others (.ofx) | Use the bank statement import of your software |

From your bank, download the CSV if there is one; otherwise try the PDF statement from its website. The page reads some text PDF statements, but many layouts don't work yet. We have tried the import itself in GnuCash and in Xero's demo company, not yet in the others (see [Where it has been tested](#where-it-has-been-tested)).

## Free version and paid version

| | Free (this repository) | Paid ($39 once) |
|---|---|---|
| Transactions per file | 10 | Unlimited |
| CSV and some text PDFs as input | Yes | Yes |
| QBO, QFX, OFX, QuickBooks Online CSV | Yes | Yes |
| Combine several CSV statements of one account into one file | No (one file at a time) | Yes |
| Check the running balance column, and the opening and ending balances you enter | First 10 transactions only; the balances you enter are checked only if the whole file was converted | Yes |
| Updates | This repository | 1 year of free updates |

The paid version isn't on sale right now. If you already bought it, the refund terms in your receipt haven't changed.

Full refund if it doesn't read your statements correctly, or if QuickBooks or Quicken refuses to import the file it makes. Write to the contact email in your Payhip receipt within 14 days of purchase.

## Bank stopped offering QFX or QBO downloads?

The converter is meant for this, but it can't be downloaded right now. The guide for Quicken, including the "unable to verify the financial institution" error: [docs/quicken-bank-stopped-qfx.md](docs/quicken-bank-stopped-qfx.md)

## Check a bank CSV before you upload it

`import-checker.html` lists the lines of a bank CSV that QuickBooks Online or Xero are likely to reject or misread, and what to change. It runs offline and is free. It only checks the file and doesn't change it.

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

## Where it has been tested

| Checked | Not yet checked |
|---|---|
| Chrome and Edge on Windows: five published PDF samples, made-up CSV files and the page itself (v0.2.36) | Importing into Quicken (Windows or Mac) |
| Chrome on Windows, paid and free version: made-up files, and three password-protected PDF files, which the page refused with a message (v0.2.49) | |
| QFX, QBO and OFX output read by the ofxtools parser | Importing into QuickBooks Desktop or Online |
| GnuCash 5.5 on Linux: made-up files imported through its own import window, then every date, amount and description compared with the original. This covered OFX, QFX and QBO, checking and card accounts, five currencies, 5,000 lines, and importing the same file twice (v0.2.42) | GnuCash on Windows or Mac, importing into Wave |
| Xero's demo company (Global), December 24, 2026: 10 made-up transactions each as OFX, CSV, QBO and QFX, with the dates, amounts and money in and out all right (v0.2.46) | A real Xero organization or bank account, card accounts in Xero |
| Synthetic CSV and text-PDF statements | Real statements from most banks |
| Firefox 153 on Linux: 74 made-up CSV and PDF inputs opened and saved in all four formats, with the same results as Chrome (v0.2.42) | Safari itself, Firefox on Windows or Mac |
| WebKit 2.52 on Linux, the browser engine that Safari is built on: the same files, with the same results (same version) | |
| Five text-PDF sample statements published by US banks and credit unions (fictional account holders), from 2002 to 2025: dates and amounts were right on all 62 lines (v0.2.39). In one, the ending balance, the last day of the period and some descriptions were wrong; v0.2.40 changes how these are read. Two statements cover two accounts each; since v0.2.43 the page asks which account to convert | |
| 15 other published text-PDF samples, most of them "how to read your statement" guides (v0.2.44): 8 could not be read, and the page said so. On the other 7, no wrong date or amount could be saved unless you told the page to go ahead after its question. We used these samples to fix the page, so your statement can do worse | Most of these layouts with a real statement |
| We also tried 17 published PDF samples that we hadn't used while building the page (v0.2.49). 11 could not be read (5 of those were images or had no transaction table), and the other 6 stopped with a question. None was saved without asking | |

If you try it somewhere in the right-hand column, please open an issue saying what worked or what failed. Don't attach a real statement.

## Limits

- Scanned (image) PDFs and password-protected PDFs can't be read.
- One file holds one account. When a PDF or CSV covers several accounts and the page recognizes them, it asks which one to convert; open the file again for the next one. It doesn't recognize every such file, and then the accounts end up in one list.
- When a statement prints no year, or its dates don't fit the transactions, the page asks for the year of the last transaction. The year in your file is then the one you gave: the page can't tell when it is wrong.
- When the transactions in a PDF are a picture, or part of a date or amount is missing from its text, they can't be read, even if other text on the page can.
- When a PDF's own balances, totals or dates don't fit the lines that were read, or a line with an amount was left out, the page says so and holds the download until you have checked. It can't notice every mistake, so compare the number of transactions and the total with your statement. If your bank offers a CSV, use that.
- When a CSV doesn't show whether 03/04 is March 4 or April 3, or which amounts are money out, the page asks before you can download. Your answer stays on the page, and you can change it. The page can't tell when an answer is wrong.
- Some CSV files list payments under Credit and deposits under Debit. The page may not notice this when the descriptions are only shop names and there is no balance column. Check in the preview that money out is negative.
- If no amount has a sign and money in and out are mixed, the page can only go by the descriptions. It lists what it would read as money in, and you need to compare that with your statement.
- Tested in current Chrome and Edge on Windows, and in Firefox on Linux. On a Mac, try the free version first.
- GnuCash turns the time in the file into the time zone of your computer. The page picks a time that fits the computer you convert on, so import the file on a computer set to the same time zone.
- On credit card PDFs, an interest line without a date is added only when the previous and new balances show that it belongs there. Otherwise the page lists it and holds the download, and you add it by hand.
- Statement layouts vary. If yours doesn't convert correctly, please open an issue describing the layout (don't attach a real statement).

## License

BankFile Bridge free version: free to use; redistribution of modified copies is not permitted.
Includes pdf.js (https://github.com/mozilla/pdf.js), Copyright Mozilla Foundation and contributors, under the Apache License 2.0. The full license text is at the end of the HTML file.
