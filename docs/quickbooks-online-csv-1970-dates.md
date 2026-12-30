# QuickBooks Online shows 01/01/1970 dates or "Error Importing" after a CSV upload

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

Dates of January 1, 1970 or a general import error can be a symptom of invalid or misinterpreted dates, as described by QuickBooks Community participants, including Intuit staff. This specific error has not been reproduced in our own QuickBooks Online account. Do not assume that every such error has the same cause.

## Inspect the original CSV

Look for mixed date formats such as 12/03/2026 and 2026-12-03, day/month order that differs from the selected format, weekday or time text, and summary rows above the header. Read the source as plain text and compare ambiguous dates with the bank statement. [Intuit's UK CSV guide](https://quickbooks.intuit.com/learn-support/en-uk/help-article/bank-transactions/prepare-csv-file-bank-upload-quickbooks/L4BjLWckq_GB_en_GB) describes consistent dates and Windows CSV for Mac users; its [US CSV troubleshooting](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/common-errors-importing-bank-transactions-using/L02IgW462_US_en_US) discusses matching the mapped date format. Check the current instructions for the account's region.

## Previously imported transactions

Before changing anything, check the destination account and which transactions actually appeared. Keep the original CSV and existing accounting records. Back up the books. If the records are already added or reconciled, ask Intuit support or a bookkeeper about excluding, undoing or correcting them; do not assume it is safe to delete or reimport everything. Compare each row including the date, amount, direction, reference and currency to avoid omissions or duplicates.

## Other possible causes

An incorrectly mapped debit/credit column, invalid blank or zero cells, unusual text, or an account configuration may be involved. The list is not a confirmed diagnosis. Intuit's [bank upload troubleshooting](https://quickbooks.intuit.com/learn-support/en-us/help-article/bank-transactions/fix-bank-upload-errors-quickbooks-online/L6FBh3zDC_US_en_US) discusses account-related errors; check whether the documented error matches yours before changing connection or account settings. We have not confirmed a specific rejected character list or bulk date-correction method.

For the general three-/four-column format, see [CSV columns](quickbooks-online-csv-columns.md). Do not use the discontinued converter to create a new file.
