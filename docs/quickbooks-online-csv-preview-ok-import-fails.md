# QuickBooks Online shows the CSV preview but the import fails

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

A preview may be followed by an error or missing transactions. We have not reproduced this exact error or established which of the possible causes below applies. These are ways to narrow down the issue without using the discontinued products.

## Before changing anything

1. Keep the original file and the exact error message. Note the number of rows in the preview and the date range, account and currency intended.
2. Compare the actual destination account with the original. Determine which transactions, if any, already exist. Do not assume an error means zero rows were added or that the software will identify duplicates automatically. A same-date, same-amount row is not necessarily the same transaction.
3. Keep a backup before correcting records. For a parent or subaccount error, review [Intuit's official bank upload error guidance](https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-transactions/fix-bank-upload-errors-quickbooks-online/L6FBh3zDC_US_en_US). Ask Intuit support before changing a connection or subaccount; that guidance may not apply to a general missing-information error.

## Inspect the bank file

Confirm the Date, Description and Amount columns, or the separate incoming/outgoing columns. Check actual amounts in the original statement. Do not invent zero values for missing transactions. Confirm the date format, currency, amount direction, and preserved descriptions. [Intuit's CSV troubleshooting](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/common-errors-importing-bank-transactions-using/L02IgW462_US_en_US) notes that some characters can affect upload. A long description is only a possible factor; we have not confirmed a length limit or causal link.

Compare any overlapping dates using genuine references, amounts, descriptions and directions. A one-cent difference requires further investigation; it does not prove that two records correspond to different transactions. If official support recommends a test, use fictional rows in an appropriate isolated test environment, not your real books. An isolated success or failure is not conclusive evidence of the cause. Consult Intuit or your bookkeeper before changing existing records.

See [date-format checks](quickbooks-online-csv-1970-dates.md) and [CSV columns](quickbooks-online-csv-columns.md) for general file inspection.
