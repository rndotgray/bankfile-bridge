// Expected results for the 5 unusual bank CSVs in tests/fixtures. Amounts are in minor units (cents, paise, ...).
module.exports = [
  { file: '01-de-semicolon-dmy-dot.csv', currency: 'EUR', delimiter: ';', count: 5, total: 199845, ending: 699845,
    first: ['2026-03-02', -8420, 'Stadtwerke Beispielstadt'], last: ['2026-03-31', -490, 'Beispielbank'],
    note: 'semicolons, 31.03.2026 dates, 1.150,00- (dot thousands, decimal comma, trailing minus), lines above the header, BOM' },
  { file: '02-uk-dash-dmy-quoted.csv', currency: 'GBP', delimiter: ',', count: 5, total: 73526, ending: 323526,
    first: ['2026-02-03', -6840, 'Fictional Energy Ltd'], last: ['2026-02-28', -4210, 'Sample Rail'],
    note: '03-02-2026 dates, quoted "£1,250.00", a comma inside a description, Paid out / Paid in columns' },
  { file: '03-in-dmon-lakh-drcr.csv', currency: 'INR', delimiter: ',', count: 5, total: 7887150, ending: 29937150,
    first: ['2026-01-02', 12500000, 'NEFT-FICTIONAL TRADERS'], last: ['2026-01-31', 121200, 'INT.PD'],
    note: '02-Jan-2026 dates, lakh grouping 1,25,000.00, unsigned amounts with a "Dr / Cr" column' },
  { file: '04-fr-tab-space-thousands.csv', currency: 'EUR', delimiter: '\t', count: 5, total: 137855, ending: 337855,
    first: ['2026-04-06', -7215, 'PRLV SEPA EXEMPLE ÉNERGIE'], last: ['2026-04-30', -250, 'FRAIS TENUE DE COMPTE'],
    note: 'tabs, Libellé / Solde headers, no-break space thousands, U+2212 minus sign' },
  { file: '05-ch-pipe-apostrophe.csv', currency: 'CHF', delimiter: '|', count: 5, total: 436305, ending: 1536305,
    first: ['2026-05-01', -24560, 'Beispiel Versicherung AG'], last: ['2026-05-31', -300, 'Kontoführung'],
    note: "pipes, 01.05.26 dates, apostrophe thousands 2'150.00, Belastung / Gutschrift headers" },
];
