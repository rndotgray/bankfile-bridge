# Problems in older versions of BankFile Bridge

> **Please stop using BankFile Bridge, every version, free or paid, and [check any file it made](../README.md#if-you-imported-a-file-it-made).** This includes files you haven't imported yet and months you've already reconciled. Do not import unchecked files. Check the account, currency, transaction count, date, amount, money in or out, and ending balance against your original statement, not just the totals.
>
> In our own tests, it saved wrong amounts or dates from some bank files, often without a warning. It could also put transactions from several accounts into one file. This affects v0.2.49 and earlier versions, free and paid. We've stopped both downloads.
>
> Known examples include amounts in cents (they can come out 100 times too large), dates that start with a two-digit year such as 26-03-02, more than one account in one file, and a currency other than US dollars.
>
> In PDFs with two dates on each line, choosing **Transaction date** after you open the file can leave the posting dates in the saved file, without a warning. The totals can still match.
>
> In v0.2.49, the last distributed version, free and paid, clicking **Change** to answer a question again could reset a setting you had changed later: the currency, **Flip signs** or the date order. There was no warning identifying the reset setting. After answering again, we could save OFX files with the wrong currency, signs or dates. We confirmed this in Chromium 156 on Linux. We haven't checked earlier versions or other browsers for this issue.
>
> In other files, the transactions were right, but the ending balance or the account type was wrong. A credit card could be saved as a checking account, and the ending balance could differ from the closing balance on your statement. There may be more problems that we haven't found.

Open the page and look at the bottom: it says, for example, "BankFile Bridge v0.2.49".

If you have already made a file with any version, compare every transaction with your original statement before you rely on it.

## Not fixed yet: v0.2.49 and earlier

These versions can save a wrong file without a warning. Please don't use them for any file. These are examples, not a complete list:

- The amounts are in cents, for example in a column named "Amount (cents)". Every amount can come out 100 times too large.
- The dates start with a two-digit year. 26-03-02 can be read as March 26, 2002.
- One file holds more than one account, one under the other. The transactions of all accounts go into one file.
- The amounts aren't in US dollars. For some of these files, Currency stays on USD without a warning. Check it before you save.
- The file is a PDF with two dates on each line, for example a transaction date and a posting date. If you opened the PDF and then chose **Transaction date** under "If there are two dates, use", the setting changed, but the preview and the saved file could keep the posting dates, without a warning. A transaction near the end of a month can land in the wrong month. The balances, the totals and the first and last dates can still match. We reproduced this with one test PDF saved as an .ofx file, in 46 builds of each edition, free and paid, up to v0.2.49. We haven't checked every copy we released, other PDF layouts or the other file formats, and we don't know a reliable workaround. Don't import a file you made this way. If you already have, compare the date of every transaction with the date column you meant to use on your original statement.

Two more problems leave the transactions right but make other parts of the file wrong. The page may show a note, but it still lets you save:

- The file is from a credit card, but the page doesn't recognize it as one. It can be saved as a checking account, with the amount you owe as a positive balance.
- The balances in the file are the ones before each transaction, or the opening balance is repeated on every line. The ending balance can then be wrong.

## Fixed in later versions

If one of these fits a file you converted, compare that file with your statement. There is no version to download, so skip the parts below that say to download it or convert a file again.

If you downloaded v0.2.25 or earlier (the version is at the bottom of the page), download it again. In those versions, settings from one file, such as "Flip signs", the account number and the ending balance, stayed on when you opened the next file, so the second file could get the wrong signs, account details or balance. Check any file you converted that way against the original statement. Since v0.2.26, each file starts from the default settings.

Up to v0.2.27, a file with "credit" or "card" anywhere in its name, such as `debit-credit.csv` or `credit-union-checking.csv`, was set to **Credit card** as the account type. If you converted a checking or savings account from a file with such a name, download the page again, convert the file again and check **Account type**.

Up to v0.2.30, a credit card file without "card" in its name, such as `activity.csv`, was treated as a checking account without a note. If your card's file lists purchases as positive amounts and you converted it that way, the signs are the wrong way round. Convert it again with **Account type** set to Credit card and **Flip signs** on. Since v0.2.31, the page points this out when the file has a "payment - thank you" line or a card number column.

Up to v0.2.33, a CSV with transactions in more than one currency was added up as if they were all in the same currency. Since v0.2.34, the page asks which currency to convert first. In the full version, combining files that are each in a different currency did the same up to v0.2.35.

In the full version up to v0.2.36, each combined file had its date order worked out on its own. If one file had a day above 12 and another didn't, 02/04 could be read as April 2 in one and February 4 in the other. If you combined such files, compare the dates with your statements.

In v0.2.36 only, if **Currency** was set to one without cents, such as JPY, and you then chose "Only USD" for a file with several currencies, the amounts were rounded to whole dollars. Download the page again and convert the file again.

Up to v0.2.41, descriptions could be wrong in two kinds of PDF.

- If the bank prints the date and amount level with the middle of a two-line description, the first line could go to the transaction before.
- If the description column has no heading, or one the page doesn't know, dates inside a description were left out, and text below the table could be added to the last transaction.

If the descriptions matter to you, convert the PDF again with the current version.

Up to v0.2.41, some letters outside plain English were lost in .qbo, .qfx and .ofx files: "ŁÓDŹ" became "?ODZ" and "MÜNCHEN" became "MUeNCHEN". Now they become "LODZ" and "MUENCHEN". Characters with no plain equivalent, such as Japanese letters, are still written as "?", and the page now says so.

Up to v0.2.41, .qbo, .qfx and .ofx files imported into GnuCash on a computer set to New Zealand time during daylight saving time could show transactions one day late. The same happened in Samoa, the Chatham Islands and the Line Islands. If that fits, convert the file again and compare the dates.

Up to v0.2.41, if all the amounts were in a currency that isn't in the **Currency** menu, such as SEK or KWD, the page told you to change **Currency** to it but didn't offer it. The file was then marked with the wrong currency, and currencies with three decimals were rounded to two. Convert such a file again and choose the currency. It is in the menu once the file is open.

Up to v0.2.40, the ending balance could be the one from the first transaction of the last day instead of the last one. This happened when a file with a balance column lists the newest transaction first and all its transactions are on one day, or when it lists the days newest first but the transactions within a day oldest first. If your file looks like this, compare the ending balance with your statement.

Up to v0.2.39, three things could go wrong in a PDF:

- If the ending balance in the summary differs from the balance on the last transaction line (for example, when pages are missing), the file got the one from the last line without a word. The page now asks which one to use.
- If a description wraps and one of its lines says only something like "CARD PURCHASE" or "REFUND", and the table has a single Amount column without signs, the lines after it could come out with the wrong sign.
- If the bank prints the first line of a description above the date and amount, that text went to the transaction before.

If your PDF looks like one of these, convert it again with the current version and compare it with your statement.

Up to v0.2.38, in a PDF whose first table stands under a heading such as "Withdrawals" and has one unsigned Amount column, the lines of that first table came out as money in. In a PDF whose sections are headed "Payments" and "Purchases" and where payments have a minus, payments and refunds came out as money out. If your PDF looks like this, convert it again with the current version and compare the signs with your statement.

From v0.2.34 to v0.2.37, if you turned on **Flip signs** for a CSV without column headings and then answered "Yes, money out", all the signs came out the wrong way round. Convert the file again with the current version.

Up to v0.2.37, a CSV without column headings that has money out and money in as two columns could come out with wrong signs or missing lines if some lines had no amount at all (such as a note), or if it had a check number column. Convert such a file again and compare the number of transactions and the total with your statement.

Up to v0.2.37, amounts in Hungarian forints or New Taiwan dollars lost their decimals, and Kuwaiti dinars and other currencies with three decimals were rounded to two. These currencies are not in the **Currency** menu until you open a file that uses them (since v0.2.42; from v0.2.34 to v0.2.41, only if the file had more than one currency).

Up to v0.2.34, a column such as "balance_transaction_id" could be read as the balance, which put a wrong ending balance in the file, and lines with a payout status of "failed" were converted. If your CSV has such a column, convert it again.

Up to v0.2.32, some kinds of bank CSV could give wrong amounts. If you converted one of them, convert it again and compare the total with your statement:

- Files without a header row that have separate money-out and money-in columns: purchases became positive and deposits were left out.
- Files with unsigned amounts and "Debit" or "Credit" in another column, such as "Type of Transaction" or "Credit Debit Indicator": debits became positive.
- Files with a "Fee" column or lines marked pending or reverted: fees were ignored and those lines were converted.
- Files with a "Local Currency Amount" column beside debit and credit columns: debits became positive.

Up to v0.2.43, credit card PDFs could come out wrong, often without a note on the page. If you converted one, compare fees, interest and the total with your statement, or convert it again with the current version.

- Fees under their own heading could get the opposite sign of purchases.
- Interest under the heading "Interest Charged" was left out.
- The payment due date could be taken for the last day of the statement.
- When purchases were printed as positive amounts, the page only showed a note. Now it holds the download until you decide about the signs.

Up to v0.2.42, these PDF statements could come out wrong, often without a note on the page. If you converted one, compare the number of transactions, the signs and the total with your statement, or convert it again with the current version.

- Statements with two accounts: the second account could get the wrong signs, and a "Summary by check number" was added as extra transactions.
- Lines whose description starts with "Total" or contains "Balance" or "Continued", such as TOTAL WINE or NEW BALANCE STORE, were left out.
- Amounts with a long dash behind them (`13.45–`), and amounts of 1,000 or more printed without a comma or right up against the next column, were left out.
- Amounts printed slightly higher than their dates could go to the transaction before.
- Section headings or lines printed on a dark or shaded bar could be taken for hidden text. Transactions or signs were then wrong.
- A line without a date, where the bank prints each date only once a day, was left out.
- When every line was money out and the amounts had no sign, they came out as money in.
- Money in and money out on one line were turned into the difference.

Up to v0.2.42, three kinds of CSV could come out wrong:

- Card files with no signs and a Type column (Purchase, Payment, Refund): every line came out as money in, and "Flip signs" then turned the payments round as well.
- German files with lines marked "Vorgemerkt" (not booked yet): those lines were converted too.
- Square sales files: the fees were used as the amount.

Up to v0.2.44, these CSV files could come out wrong without a note on the page. If you converted one, compare the dates, the signs and the number of transactions with your statement, or convert it again with the current version.

- Files with several accounts, told apart by an account number or account name column: all accounts went into one file.
- Files where no amount has a minus sign: the direction in a column such as "Withdrawal" and "Deposit", "D" and "C", or "CR" behind the amount was not always used, and every line could come out as money in.
- Apple Card, Discover and other card files that list purchases as positive amounts: not all of them got a note about the signs. Now the page asks before the download.
- Files with money out and money in under headings such as "Charges" and "Payments": the lines of one side were left out, with a note that was easy to miss.
- Lines that were not final yet: PayPal lines marked "Memo", and lines marked on hold, authorized or "Umsatz vorgemerkt".
- Lines called "Total", "Opening balance" or "Closing balance" with an amount were converted as transactions.
- Revolut files: the date a payment was started was used instead of the date it was completed.
- German amounts without cents (`1.450`) were read as 1.45, and amounts with a decimal comma could be 100 times too large if empty cells contained `0.00`.
- Lines whose date or amount could not be read were left out and listed only under the skipped lines.
- Files that list payments under "Credit" and deposits under "Debit", as in the 4-column example in QuickBooks' help: all signs came out the wrong way round, with at most a general note about the signs. Now the page shows you one line and asks.

Up to v0.2.45, these PDFs could not be read, and the page said so:

- Statements that print no year anywhere. Now the page asks for the year.
- Statements that print all amounts without cents, such as "$1,500".
- Statements that write the dates with the whole month name first, such as "April 1".
- Statements with a frame, an arrow or another shape drawn around the table: the text inside was taken for covered text and left out.

Up to v0.2.45, the year could come out wrong in these PDFs. The page held the download, but did not name the year:

- Samples with dates such as `4-1-20XX` were read as 2020.
- Statements whose lines have no year, with a day-first date such as `15/10/25` at the top. The transactions could be dated one year too early. This can still happen when the PDF stores the date in pieces, so check the date range the page shows.

Up to v0.2.45, the first transaction of a PDF could be left out without a message when its date could not be read. Now the page names the line and holds the download. If you converted a PDF, check that the first transaction in your statement is in your file.

Up to v0.2.46, some CSV files from banks outside the US were converted with the wrong amounts, and the page did not always say so:

- Files with a "Value" or "Valuta" column that holds a date: the date could be read as the amount, for example `20260827` as 20,260,827.00.
- Files without headings, or with headings the page doesn't know (such as Swedish, Czech or Turkish): the balance, a reference number, or the amount in the shop's currency could be used as the amount. If money out and money in are in two columns, one of them could be left out.
- One column for both sides, with a heading such as "Money In/Out": every line could be read as money in. Under "Cargo/Abono" with the letters C and A, money out could be read as money in.
- Files that also have a column for the number of debits or credits, or a summary table above the transactions: a count or a reference number could be used as the amount.
- Card files with the amount in the shop's currency beside separate debit and credit columns: the shop's amount could be used.
- Amounts written with three decimals, such as `45.100` for 45.10: they could be read as 45,100.00.
- Card files without headings that have a minus only on payments: purchases could be read as money in, and payments as money out.
- Card files without any minus sign whose balance column shows what is owed: the direction could be the wrong way round.
- Lines for a refused or deleted payment, or an opening or closing balance, with the words in another language: they could be converted as transactions.

Compare the amounts and the number of transactions with your statement. If they don't fit, convert the file again. If the page can't tell which column is the amount, it now stops and asks you to choose it under **Columns**.

Up to v0.2.47, a credit card CSV with one amount column could come out with every sign the wrong way round, without a word from the page. This happened when purchases had no minus sign, payments did, and the page knew none of the descriptions. A balance column didn't help, because on a card it can show what you owe. The page now shows you one line and asks, unless something in the file says which amounts are money out. It asks about some bank account files too. If you converted a card file, check that purchases are money out in your software. If they are money in, convert the file again.

Up to v0.2.48, a CSV with two balance columns, one before and one after each transaction, could come out with money in and money out the wrong way round when its amounts had no signs, even after you answered the question on the page. The ending balance could be the one before the last transaction. If your bank's file has two balance columns, compare a few lines and the ending balance with your statement.

In v0.2.47 and v0.2.48, a DATEV export for bookkeeping could be read as one transaction of 1.00. It is not a bank statement, and the page now stops and says so.
