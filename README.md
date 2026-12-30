# BankFile Bridge: distribution ended

> **Please stop using BankFile Bridge, every version, free or paid, and [check any file it made](#if-you-imported-a-file-it-made).** This includes files you haven't imported yet and months you've already reconciled. Do not import unchecked files. Check the account, currency, transaction count, date, amount, money in or out, and ending balance against your original statement, not just the totals.
>
> We have ended sales and distribution. Our tests found that the software could save incorrect transactions or account details, often without a warning. A matching total or balance does not mean the individual transactions are right. We do not know the full range of affected files or whether anyone's actual records were affected.
>
> **Sales and distribution of QFX Repair and the bank CSV import checker have ended. Please stop using all versions of those tools as well.** See the separate notes below. Do not use these tools to correct an earlier output.

## Why we stopped distribution

Known examples include amounts in cents (they can come out 100 times too large), dates that start with a two-digit year such as 26-03-02, more than one account in one file, and a currency other than US dollars. Other examples include incorrect ending balances and account types.

In PDFs with two dates on each line, choosing Transaction date after opening the file could leave posting dates in the output without a warning. The totals and first and last dates could still match. [Test details and limitations](docs/older-versions.md#not-fixed-yet-v0249-and-earlier).

In v0.2.49, the last distributed version, free and paid, clicking **Change** to answer a question again could reset a setting you had changed later: the currency, **Flip signs** or the date order. There was no warning identifying the reset setting. After answering again, we could save OFX files with the wrong currency, signs or dates. We confirmed this in Chromium 156 on Linux. We haven't checked earlier versions or other browsers for this issue. All three conditions were reproduced in both editions (six tests).

These are examples, not a complete list of affected inputs or defects. [Historical problems and test scope](docs/older-versions.md).

## If you imported a file it made

The same checks apply if you have not imported the file yet.

1. Stop using the converter. Keep your original bank or card statement, the file it made, and any existing accounting records. Do not overwrite or delete them. Before changing accounting records, make a backup.
2. Match the account and currency. Check the account number and type, including whether it is a card account. When the file has no currency column, verify the currency from the original account. An unknown currency or balance is not a verified value.
3. Count transactions and compare dates. Match every transaction to the statement, including months already reconciled. Check the intended date column (transaction date or posting date), year, month and day, and identify missing or duplicate transactions. The day and month can be swapped, and for the 1st to the 12th that still looks like a normal date. Do not match by row order alone.
4. Compare each amount, money in or out, description and reference, including fees and interest. An amount can be 100 times too large. On a card account, purchases should be money out, and card payments and refunds should be money in.
5. Compare the opening and ending balances at the same dates, and incoming and outgoing totals. If you chose to write 0.00 because you didn't know the balance, the file says 0.00, not your real balance. Matching totals can hide errors: two amounts of 20 and 35 can be swapped without changing their sum of 55.
6. If any item differs or cannot be verified, do not use the output. If you have already imported it, do not automatically import it again or delete the existing entries. Ask your accounting software's support team or bookkeeper how to correct the records, especially for reconciled or closed periods or filed tax returns. If your bank supplies a suitable original file, or manual entries are appropriate, ask your software's support team which correction method to use.

If the fields you checked match, you found no discrepancy in those checks. That does not guarantee that the file is correct. We cannot give you accounting or tax advice.

## QFX Repair

QFX Repair is a separate tool. Sales and distribution have ended. Please stop using QFX Repair too. If you used it, keep both the original QFX and the repaired file, and compare them with your original statement. Do not import unchecked files. In testing of its most recently distributed version, v0.1.6, 10 of 13 synthetic cases that should have stopped or required further information could still be saved. The test report recorded some notification for all 10 cases. In some inputs, amounts or dates could not be interpreted, account numbers or dates were missing, or an investment account was present. In other cases the name or memo text changed. These tests do not establish what happened to a customer's records; independent reproduction of v0.1.6 and actual Quicken imports are not confirmed.

Keep both the original QFX and repaired QFX, as well as the original statement. Compare the account details, currency, date, amount, incoming/outgoing direction, transaction count and identifiers, names, memos and balances. Check against the statement and existing accounting records, not just the two QFX files. Do not use unchecked or discrepant output. If already imported, follow the backup and correction guidance above. Do not attempt further repair with QFX Repair.

## Bank CSV import checker

Sales and distribution of the import checker have ended. In our tests it gave wrong advice about some dates and amounts. If you have a copy of import-checker.html, stop using it. Check the original statement against any file you changed on its advice, including every transaction, account, currency and balance.

## Sales, refunds and support

BankFile Bridge sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. The paid version isn't on sale. If you already bought it, your purchase terms and the refund terms in your receipt haven't changed.

Full refund if it doesn't read your statements correctly, or if QuickBooks or Quicken refuses to import the file it makes. Write to the contact email in your Payhip receipt within 14 days of purchase.

For questions or a refund request, use the contact email already stated in your Payhip receipt or the seller information. Please do not post actual statements, account numbers, complete transaction files or other personal financial records in a public issue or send them as evidence. A description of the problem without personal information is enough to start.

We are sorry. In our tests, the last distributed version of BankFile Bridge could still save an incorrect file without a warning.

## Download

There is no download. Do not use any previously obtained copy.

## Guides

Earlier guides and sample files are historical records. The steps that used BankFile Bridge, QFX Repair or the import checker have been removed. The guides may still contain accounting-software steps that have not been checked against current versions. No guide is a recommendation to use these products. For current accounting-software procedures, refer to the official help for your software or ask its support team.

- [My bank stopped QFX downloads: supported options in Quicken](docs/quicken-bank-stopped-qfx.md)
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

The [fictional source statement examples](samples/README.md) are retained for format reference only. They are not import instructions.

## Where it has been tested

The earlier test results, including synthetic file tests, GnuCash 5.5 on Linux (v0.2.42), and Xero's demo company (v0.2.46), are historical records, not evidence of suitability for use. QuickBooks Desktop, QuickBooks Online, Quicken and Wave imports were not confirmed in those tests. They did not cover every version, accounting application, statement layout or real account. Later testing found the problems described above even in the last distributed version.

See [older versions](docs/older-versions.md) for recorded defects and the scope of the recent tests.

## Limits

Some bank file layouts could not be read at all; scanned and password-protected PDFs were unsupported. Reading a file, showing a preview or matching totals did not ensure that the output was correct.

## License

The original license terms remain unchanged. BankFile Bridge distribution has ended. Please stop using it; the license notice is retained for historical and attribution purposes.

BankFile Bridge free version: free to use; redistribution of modified copies is not permitted.

This original license notice does not mean that the software is safe or available. The distribution and stop-use notice does not amend the license.
Includes pdf.js (https://github.com/mozilla/pdf.js), Copyright Mozilla Foundation and contributors, under the Apache License 2.0. The full license text is at the end of the originally distributed HTML file (not the current static stop notice).
