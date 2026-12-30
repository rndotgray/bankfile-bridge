# Xero bank statement CSV: dates come in with day and month swapped

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

## Recognize ambiguous dates

For example, 03/11/2026 means 3 November if the bank uses day/month/year, or March 11 if it uses month/day/year. A file with only ambiguous dates can look acceptable even when month and day were interpreted incorrectly.

Six fictional day-first dates illustrate the problem: 03/11, 05/11, 09/11, 12/11, 15/11 and 28/11. A month-first interpretation would put the first four in March, May, September and December, and the last two would be invalid. This is a date interpretation example, not a test of Xero's import behavior.

Inspect the original CSV in a text editor. A first component greater than 12 can help identify day-first order; if all are ambiguous or formats are mixed, confirm each date against the original statement. Do not infer an entire file from one row if formats vary. [Xero's CSV import guide](https://central.xero.com/0/article/Import-a-CSV-bank-statement) and [import mapping guidance](https://central.xero.com/0/article/Change-the-way-Xero-imports-CSV-bank-statements) describe date and mapping settings in official indexed text; the full pages were not readable and exact saved-setting behavior or regional screens were not independently confirmed. Follow the official guidance for your organisation.

## Previously imported rows

Keep the original statement and existing records. Check every date against the bank and identify the affected records. Do not delete or reimport whole statements automatically. Make a backup or appropriate export, and consult Xero support or an accountant before changing reconciled or closed periods.
