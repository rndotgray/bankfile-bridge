# QuickBooks Online won't accept your bank CSV: make a clean 3-column file

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

## Check the format of the original CSV

[Intuit's US bank transaction guidance](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/manually-upload-transactions-quickbooks-online/L0rE9OXBz_US_en_US) and [UK CSV formatting guide](https://quickbooks.intuit.com/learn-support/en-uk/help-article/bank-transactions/prepare-csv-file-bank-upload-quickbooks/L4BjLWckq_GB_en_GB) describe a three-column layout (Date, Description, Amount) and a four-column layout (Date, Description, Credit, Debit). Check the version for your country before preparing a file. The guidance describes consistent date formatting, no weekday text, and leaving zero amount cells blank; the UK guide also specifies Windows CSV for Mac users. Do not automatically delete real transactions just because a cell is zero or blank. The original bank statement, not the apparent CSV format, determines what actually happened.

Extra summary rows, additional header lines, thousands separators, or two date columns can make a file difficult to map. Inspect a copy as plain text because a spreadsheet can change its appearance or values.

A fictional three-column example is:

```
Date,Description,Amount
12/01/2026,PAYROLL ACME CO,2150.00
12/03/2026,"CITY WATER UTILITY, ACCT 77",-48.17
12/04/2026,GROCERY MART 0412,-63.90
```

This illustrates consistent formatting, one header, decimal amounts, quoted commas and incoming/outgoing amounts. It does not prove that an arbitrary file will import correctly.

## If an upload failed

Confirm the destination account and currency, the meaning of each money-in or money-out column, and whether any transactions were already added. A card's sign convention can differ from a bank statement. Check the date format you intended, not just the appearance of it in a spreadsheet. Keep a backup before correcting accounting records. If the correct mapping or values are unknown, stop and consult Intuit's official support or your bookkeeper rather than guessing. We have not tested a QuickBooks Online import ourselves.

See [Intuit's bank upload troubleshooting](https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-transactions/fix-bank-upload-errors-quickbooks-online/L6FBh3zDC_US_en_US).
