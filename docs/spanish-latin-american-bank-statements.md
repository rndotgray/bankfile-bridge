# Bank statements from Spain or Latin America in Xero or QuickBooks Online

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

## Check formats, not assumptions about a country

Spanish-speaking banks may use different decimal separators, date orders and headings. For example, 2.400,00 and 2,400.00 can each mean 2,400 depending on the convention. 02/07/2026 could mean July 2 or February 7. Confirm the bank's actual format from the source statement, including a date that unambiguously distinguishes month and day.

Headings can help identify columns but do not prove their meaning in every bank:

| Possible meaning | Examples |
|---|---|
| Date | Fecha, Fecha operación, Fecha valor |
| Description | Concepto, Descripción, Detalle, Histórico |
| Money out | Cargo, Debe, Retiros, Débito |
| Money in | Abono, Haber, Depósitos, Crédito |
| Amount | Importe, Monto, Valor |
| Balance | Saldo |

Verify transaction versus booking or value date, direction and currency for each account. A balance heading or a word like Saldo may be part of a real description or a summary; use the line's actual context, not keyword matching.

## Before any correction

Keep the source, any existing files and accounting records. Check every transaction and account, amounts, directions, currency, dates, reference, count and balances against the statement. If anything is uncertain, do not rely on the output. Use the accounting software's official help for supported original bank-export formats. [Intuit's US guidance](https://quickbooks.intuit.com/learn-support/en-us/help-article/import-transactions/manually-upload-transactions-quickbooks-online/L0rE9OXBz_US_en_US) describes three- and four-column bank CSVs; [Xero's CSV mapping guidance](https://central.xero.com/0/article/Import-a-CSV-bank-statement) describes signed amounts in the indexed official text (full page unreadable). Regional behavior, file encodings and actual imports have not been independently verified here. For already imported data, consult support or an accountant before making changes.

Earlier fictional tests covered Spanish, Mexican and Brazilian-style examples. They were not live Xero or QuickBooks Online imports, and earlier test results cannot guarantee correct conversion. See [PDF-only statement considerations](pdf-only-bank-statement.md) and [sign checks](xero-non-us-pdf-signs.md).
