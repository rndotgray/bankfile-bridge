# Which rows of your CSV will QuickBooks Online reject? A row-by-row check

> **BankFile Bridge can't be downloaded right now.** In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. The steps on this page that use it don't work for now. If you already have a copy, please stop using it and [check any file you imported](../README.md#if-you-imported-a-file-it-made).

QuickBooks Online often answers a bad bank CSV with one general error, or it imports some rows and drops others without saying which. This is how to find the problem rows before you upload, using a text editor.

The rules below come from Intuit's help article "Common errors for importing bank transactions using CSV" (the US, UK and other regional versions). Some details, such as the file size limit, appear in only some regions' versions.

## 1. Open the file as text

Open the CSV in Notepad (Windows) or TextEdit (Mac, Format > Make Plain Text), not Excel. Excel reformats dates and amounts when it opens a file, so it hides some of the problems below.

## 2. Check the columns

QuickBooks Online accepts only these layouts, in this order:

- 3 columns: Date, Description, Amount
- 4 columns: Date, Description, Credit, Debit

Extra columns such as Balance, Reference or Category have to go. Lines above the header, such as an account name, have to go too.

## 3. Check each row

Go down the file and mark any row that has one of these:

| Problem | Example | What to do |
|---|---|---|
| A weekday in the date | `11/02/2026 MON` | Remove the weekday: `11/02/2026` |
| Dates in a different format from the rest | `2026-11-03` among `11/02/2026` | Use one format for every row, the one you choose when mapping |
| A currency symbol or thousands separator | `"$2,150.00"` | `2150.00` |
| Brackets for money out | `($48.17)` | `-48.17` |
| An empty line | | Delete it |
| A total or balance line at the end | `,Total,"$3,037.93"` | Delete it |
| Unusual characters in the description | `GROCERY MART #0412 – PICKUP` | Try plain letters and digits if the import fails |

Also check the size of the file. The limits are 1,000 rows and 350 KB for one upload. If yours is bigger, split it by date range and keep the heading row in each part.

## 4. A worked example

`samples/qbo-messy.csv` is a made-up file with most of these problems:

```
Account: EXAMPLE CHECKING ****0000
Date,Description,Amount
11/02/2026 MON,PAYROLL ACME CO,"$2,150.00"
11/03/2026 TUE,CITY WATER UTILITY,($48.17)

11/04/2026 WED,"GROCERY MART #0412 – PICKUP",-63.90
11/05/2026 THU,TRANSFER FROM SAVINGS,"1,000.00"
11/06/2026 FRI,CARD FEE REVERSED,0.00
,Total,"$3,037.93"
```

Cleaned up for QuickBooks Online, it becomes:

```
Date,Description,Amount
11/02/2026,PAYROLL ACME CO,2150.00
11/03/2026,CITY WATER UTILITY,-48.17
11/04/2026,GROCERY MART #0412 – PICKUP,-63.90
11/05/2026,TRANSFER FROM SAVINGS,1000.00
```

If QuickBooks already took some rows from an earlier upload, check which ones are there before you upload the cleaned file. Leave those rows out, or you'll have them twice.

The zero-amount row is dropped because there's nothing to import. Keep it if you want a record of it, but it won't change any balance.

## Doing it without editing by hand

BankFile Bridge reads a messy bank CSV like the one above and writes the 3-column file for QuickBooks Online. The page lists every line it skipped and why (for example "no valid date" for a total line, or "zero amount"), so you can see what was left out before you upload. It runs offline in your browser and is free for up to 10 transactions per file: https://github.com/rndotgray/bankfile-bridge

The cleaned file above is BankFile Bridge's output for the sample. The weekday dates need version 0.2.10 or later.

To only see which rows would be rejected, without making a new file, open `import-checker.html` from the same repository and drop in your CSV. It lists each problem line and what to change, offline and free.

_Last checked: December 20, 2026._
