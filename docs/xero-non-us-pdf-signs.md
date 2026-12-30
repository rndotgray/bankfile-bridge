# Xero and a bank PDF from outside the US: money in and money out come out reversed

> **BankFile Bridge (free and paid) sales and distribution have ended. Sales and distribution of QFX Repair and the bank CSV import checker have ended. Stop using all versions of these tools. [Check every file already made or changed](../README.md#if-you-imported-a-file-it-made), including unchecked and previously reconciled records. Do not import unchecked output.** This article discusses checks using original bank records and accounting software, not those discontinued tools.

## Why directions can be misread

Statements from different banks may label their columns “Paid out” and “Paid in”, use CR/DR, or print card purchases as positive numbers. Copying a statement into a spreadsheet may lose the column or indicator that explains the direction. A number alone does not tell you whether it is money in or out. [Xero's CSV guidance](https://central.xero.com/0/article/Import-a-CSV-bank-statement) identifies receipts as positive and expenses as negative, including card payments positive and purchases negative. We could verify this in the official indexed text, not the full page or a live account. Apply it only to the Xero import format, not to every bank's source file.

## Check against the original statement

- Keep the original PDF, any existing output and accounting records. Check the account, whether it is a bank or card account, currency and statement period.
- Compare the direction and amount of **each** transaction with the bank's labels, including purchases, refunds, payments, interest and charges.
- Compare the count, opening and closing balances and incoming and outgoing totals. Offset errors can leave the net total unchanged.
- If the imported signs are reversed, do not import the file again over the existing records or simply delete a reconciled statement. Back up or preserve the records and ask Xero support or your accountant how to correct the affected statement lines. Xero's current official help should determine the correction procedure for your account.

## Historical examples

Earlier fictional tests included UK “Paid out” / “Paid in”, CR/DR, Spanish “Cargo” / “Abono”, German “Soll” / “Haben”, Italian “Dare” / “Avere” and other multilingual layouts. Those earlier OFX tests were not actual Xero imports. Later testing found incorrect outputs from the discontinued product; reported earlier test success does not establish that a file is safe.

If the bank supplies a suitable original export, consult Xero's official guidance for that format. Its [PDF statement import guide](https://central.xero.com/0/article/Import-a-PDF-bank-statement) is indexed as describing direct PDF imports for US and Canadian organisations only; we could not read the full page or verify eligibility of your bank. If not, ask the bank, Xero support or your bookkeeper for the supported alternative. For general PDF considerations see [PDF-only statements](pdf-only-bank-statement.md).
