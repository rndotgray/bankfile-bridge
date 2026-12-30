# Polish bank statements in Xero or QuickBooks Online

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

## How to read the original format

Polish statements can have dates such as 02.07.2026, amounts such as 2 400,00, and encodings such as Windows-1250 or UTF-8. Do not infer a particular encoding or currency from the language alone. Check the actual source and the currency of the account. Garbled characters may indicate incorrect decoding, not incorrect original data; preserve the unmodified original.

Common headings can help identify what to inspect:

| Possible meaning | Examples |
|---|---|
| Date | Data operacji, Data transakcji, Data księgowania |
| Description | Opis operacji, Opis transakcji, Opis |
| Memo | Tytuł |
| Money out | Obciążenia, Obciążenie |
| Money in | Uznania, Uznanie |
| Amount | Kwota, Kwota operacji |
| Balance | Saldo, Saldo po operacji |
| Currency | Waluta |

Check whether the date means operation or booking date, whether a heading has a leading character, the meaning of each debit or credit entry, and whether a balance line is a summary or a transaction. A phrase such as Saldo początkowe or Saldo końcowe alone is insufficient to classify a row.

## Verify existing data

Keep the original and outputs. Confirm the account and currency, dates, every amount and direction, text, identifiers, count and opening/closing balances. A matched total does not prove correctness. Do not import unchecked output. For a bank-provided export, check the [Intuit US upload guide](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/manually-upload-transactions-quickbooks-online/L0rE9OXBz_US_en_US) or [Xero CSV guide](https://central.xero.com/0/article/Import-a-CSV-bank-statement) and the current official import specifications for your software and country. Xero's indexed official text was readable but its full page was not; accepted encodings and regional behavior have not been independently confirmed here. Do not manually change financial records without a backup and appropriate advice.

The previous fictional tests included UTF-8 and Windows-1250, semicolons, decimal commas and sample Polish PDF layouts. They were not actual Xero or QuickBooks Online imports, and reported historical test passes do not establish that a product output is correct.
