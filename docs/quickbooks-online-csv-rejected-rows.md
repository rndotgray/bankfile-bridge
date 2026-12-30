# Which rows of your CSV will QuickBooks Online reject? A row-by-row check

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

## Inspect an original CSV or working copy as text

[Intuit's US upload guidance](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/manually-upload-transactions-quickbooks-online/L0rE9OXBz_US_en_US) and [UK CSV formatting guide](https://quickbooks.intuit.com/learn-support/en-uk/help-article/bank-transactions/prepare-csv-file-bank-upload-quickbooks/L4BjLWckq_GB_en_GB) describe three columns (Date, Description, Amount) or four (Date, Description, Credit, Debit), a consistent date format, and leaving zero amount cells blank. The US guidance lists a 350 KB transaction-list file-size limit and up to 1,000 transactions per list upload; limits and upload screens may vary. Consult your regional official help. A spreadsheet may display a changed date or amount, so check the raw text. Keep the original file unchanged.

Possible things to inspect:

| What to check | Example |
|---|---|
| Consistent date format | Avoid mixing 11/02/2026 and 2026-11-03 without checking mapping. |
| Weekday suffix | 11/02/2026 MON may not match a date-only field. |
| Separators and currency symbols | "$2,150.00" and 2150.00 may be represented differently. |
| Money direction | Verify whether brackets, a minus or separate debit/credit columns indicate money out. |
| Non-transaction summary lines | Confirm actual totals and opening/closing balances against the source; do not automatically delete rows based on a word like Total. |
| Zero and blank amounts | Follow the official format instructions; blank is not evidence of a true zero. Keep an audit record and verify meaning against the original. |
| Descriptions | Preserve the original descriptions. [Intuit's troubleshooting](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/common-errors-importing-bank-transactions-using/L02IgW462_US_en_US) notes that some characters can impede import; no universal length limit has been confirmed. Preserve the source text. |

A fictional valid-looking three-column shape is Date,Description,Amount with one header, consistent dates and decimal values. Valid-looking rows are not proof that every transaction is correct or that Intuit will accept the file.

## If earlier upload added some rows

Check what actually reached the destination account before further changes. Do not remove or reimport rows automatically: same date and amount may be different transactions. Match genuine references where possible, preserve the source and make a backup. Ask Intuit support or your accountant for a supported correction if data was added or reconciled. The exact import behavior has not been tested here.
