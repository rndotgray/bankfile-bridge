# Xero bank statement CSV: dates come in with day and month swapped

> **BankFile Bridge can't be downloaded right now.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work for now. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

You import a CSV bank statement into Xero and 3 November shows up as 11 March. Or some rows import with odd dates and others are rejected. In both cases Xero read the dates in a different order from the one the bank used.

## Why it happens

A date like `03/11/2026` is 3 November in the UK, Australia and New Zealand, and March 11 in the US. Xero can't tell which one the file means, so it uses the date format you pick during the import or the one saved from an earlier import. Some guides also point to the organisation's regional settings, so check those too. These details come from third-party guides; we couldn't open Xero's own help pages to confirm them.

If the format doesn't match the file:

- dates where both numbers are 12 or less are swapped without any warning (`03/11` becomes March 11);
- dates with a day over 12 can't be read the other way round (`15/11` has no month 15), so those rows fail.

A statement that covers only the first 12 days of a month is the worst case: every date is ambiguous, so nothing fails and almost every date is wrong (only dates like 03/03 stay the same).

## Try it with a sample file

`samples/xero-uk-dates.csv` is a made-up UK statement:

```
Date,Description,Amount,Balance
03/11/2026,SALARY EXAMPLE LTD,2450.00,3120.40
05/11/2026,CORNER SHOP 118,-12.80,3107.60
09/11/2026,ELECTRIC CO DD,-64.20,3043.40
12/11/2026,TRANSFER TO SAVINGS,-500.00,2543.40
15/11/2026,CAFE ON THE SQUARE,-7.45,2535.95
28/11/2026,RENT NOVEMBER,-950.00,1585.95
```

Read day-first, these are six November transactions. Read month-first, the first four land in March, May, September and December, and the last two can't be read at all. `samples/xero-uk-dates-ambiguous.csv` has only the first four rows, so month-first reads all of them without an error, just with the wrong dates.

## How to fix it

1. Open the CSV in a text editor and look for a date with a first number above 12. If there is one, the file is day-first. If the second number goes above 12, it's month-first. If neither does, check one transaction against your bank's website.
2. In the Xero import, choose the date format that matches the file, and check the preview of the first transactions before you finish.
3. If an earlier import saved the wrong format for that bank account, change it in the saved import settings before you import again.
4. If you already imported with swapped dates, save a copy of those statement lines first, for example as an export. Then delete that statement import in Xero and import again with the right format. If any of the lines fall in a period you've closed or reported on, talk to your accountant before you delete anything.

## Or skip the CSV date question

OFX files store dates as `20261103` (year, month, day), so there's nothing to misread. BankFile Bridge turns a bank CSV into an OFX file for Xero. We have imported 10 made-up transactions into Xero's demo company this way, and the dates and amounts were right (v0.2.46, December 2026). We haven't tried it with a real Xero organization. It works out the date order from the file. When every day is 12 or less, it asks which date is meant and holds the download until you answer. The page starts with USD, so pick your own currency under **Currency** too. It runs offline in your browser and is free for up to 10 transactions per file: https://github.com/rndotgray/bankfile-bridge

_Last checked: December 24, 2026._
