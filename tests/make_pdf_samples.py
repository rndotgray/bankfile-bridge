"""Makes made-up bank statement PDFs for the PDF reading tests. No real bank names.

Run: python3 -I tests/make_pdf_samples.py
Needs reportlab and Pillow. The PDFs are in the repository, so running the tests does not need them.

01-hidden-text.pdf     text that is not visible (white, invisible, outside the page, under a box or picture, tiny)
02-picture-rows.pdf    some transaction rows are pictures
03-duplicate-lines.pdf two lines with the same date, amount and description; one line drawn twice in the same place to look bold
04-shaded-visible.pdf  visible text only, with a background picture, striped bands, grey text and a see-through highlight: every row must be read
05-uk-paid-out-in.pdf  UK layout with "Paid out" and "Paid in" columns
06-amount-cr-dr.pdf    one Amount column with CR / DR after each number
07-es-cargo-abono.pdf  Spanish column names (Cargo / Abono), decimal commas
08-es-importe.pdf      Spanish, one signed Importe column and a "Saldo anterior" line
09-de-soll-haben.pdf   German column names, which the PDF reader does not know: must be refused with a clear message
"""
import io
import pathlib

from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import letter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

OUT = pathlib.Path(__file__).resolve().parent / "fixtures" / "pdf"
W, H = letter
COLS = {"date": 40, "desc": 95, "out": 390, "in": 470, "bal": 560}  # money columns are right-aligned (x is the right edge)
NAVY = (0.10, 0.18, 0.36)


def new(name, title="Example Community Bank", background=None):
    c = canvas.Canvas(str(OUT / name), pagesize=letter, invariant=1)  # invariant: the same bytes every time
    c.setTitle("Sample statement (fictional)")
    if background:  # a full-page background picture (painted before the text)
        c.drawImage(background, 0, 0, W, H)
    c.setFont("Helvetica-Bold", 14)
    c.drawString(40, H - 50, title)
    c.setFont("Helvetica", 9)
    c.drawString(40, H - 66, "Fictional sample for testing. Not a real bank or account.")
    c.drawString(40, H - 80, "Account number: XXXX-1234    Statement period: Jul 1, 2026 to Jul 31, 2026")
    return c


def header(c, y):
    # white header text on a dark band (white text on a dark background is visible and must be read)
    c.setFillColorRGB(*NAVY)
    c.rect(35, y - 4, W - 70, 16, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(COLS["date"], y, "Date")
    c.drawString(COLS["desc"], y, "Description")
    c.drawRightString(COLS["out"], y, "Withdrawals")
    c.drawRightString(COLS["in"], y, "Deposits")
    c.drawRightString(COLS["bal"], y, "Balance")
    c.setFillColorRGB(0, 0, 0)


def row(c, y, date, desc, out="", inn="", bal="", size=9):
    c.setFont("Helvetica", size)
    c.drawString(COLS["date"], y, date)
    c.drawString(COLS["desc"], y, desc)
    if out:
        c.drawRightString(COLS["out"], y, out)
    if inn:
        c.drawRightString(COLS["in"], y, inn)
    if bal:
        c.drawRightString(COLS["bal"], y, bal)


def row_picture(date, desc, out="", inn="", bal=""):
    """One row as a picture (no text layer). Returns the PNG and its width and height on the page (pt)"""
    scale = 4
    w, h = int((W - 70) * scale), 14 * scale
    im = Image.new("RGB", (w, h), "white")
    d = ImageDraw.Draw(im)
    try:
        f = ImageFont.truetype("DejaVuSans.ttf", 9 * scale)
    except OSError:
        f = ImageFont.load_default()
    x0 = 35
    d.text(((COLS["date"] - x0) * scale, 2 * scale), date, fill="black", font=f)
    d.text(((COLS["desc"] - x0) * scale, 2 * scale), desc, fill="black", font=f)
    for key, val in (("out", out), ("in", inn), ("bal", bal)):
        if val:
            tw = d.textlength(val, font=f)
            d.text(((COLS[key] - x0) * scale - tw, 2 * scale), val, fill="black", font=f)
    buf = io.BytesIO()
    im.save(buf, "PNG")
    buf.seek(0)
    return ImageReader(buf), W - 70, 14


def hidden_text():
    c = new("01-hidden-text.pdf")
    y = H - 120
    header(c, y)
    y -= 20
    row(c, y, "07/02", "PAYROLL DEPOSIT EXAMPLE CO", inn="2,400.00", bal="3,400.00"); y -= 16
    row(c, y, "07/05", "GROCERY MARKET 0412", out="86.40", bal="3,313.60"); y -= 16
    # white text (invisible on the white page)
    c.setFillColorRGB(1, 1, 1)
    row(c, y, "07/06", "HIDDEN WHITE TEXT ROW", out="500.00", bal="2,813.60")
    c.setFillColorRGB(0, 0, 0)
    # invisible text (render mode 3 = draw nothing). The mode is graphics state, so save and restore it
    c.saveState()
    t = c.beginText(COLS["date"], y - 6)
    t.setTextRenderMode(3)
    t.setFont("Helvetica", 9)
    t.textOut("07/07")
    t.setTextOrigin(COLS["desc"], y - 6)
    t.textOut("HIDDEN INVISIBLE TEXT ROW")
    t.setTextOrigin(COLS["out"] - c.stringWidth("700.00", "Helvetica", 9), y - 6)
    t.textOut("700.00")
    c.drawText(t)
    c.restoreState()
    y -= 16
    row(c, y, "07/12", "UTILITY PAYMENT 5521", out="112.35", bal="3,201.25"); y -= 16
    # a row hidden by a white box painted over it
    row(c, y, "07/14", "HIDDEN UNDER WHITE BOX", out="900.00", bal="2,301.25")
    c.setFillColorRGB(1, 1, 1)
    c.rect(35, y - 4, W - 70, 14, stroke=0, fill=1)
    c.setFillColorRGB(0, 0, 0)
    # a row hidden by a picture (a white patch) painted over it
    row(c, y - 1, "07/15", "HIDDEN UNDER PICTURE", out="950.00", bal="2,251.25")
    blank = io.BytesIO()
    Image.new("RGB", (400, 20), "white").save(blank, "PNG")
    blank.seek(0)
    c.drawImage(ImageReader(blank), 35, y - 5, W - 70, 15)
    y -= 16
    row(c, y, "07/20", "COFFEE HOUSE 77", out="4.75", bal="3,196.50"); y -= 16
    # rows outside the page (above and to the left)
    row(c, H + 40, "07/21", "HIDDEN ABOVE THE PAGE", out="1,000.00", bal="2,196.50")
    c.setFont("Helvetica", 9)
    c.drawString(-300, y, "07/22")
    c.drawString(-250, y, "HIDDEN LEFT OF THE PAGE")
    c.drawRightString(-60, y, "1,100.00")
    # tiny text (0.2 pt high)
    row(c, y - 8, "07/23", "HIDDEN TINY TEXT", out="1,200.00", bal="1,996.50", size=0.2)
    y -= 24
    c.setFont("Helvetica", 9)
    c.drawString(COLS["desc"], y, "Ending balance 3,196.50")
    c.save()


def picture_rows():
    c = new("02-picture-rows.pdf")
    # a picture above the header (a logo) does not count as a transaction picture
    logo = io.BytesIO()
    im = Image.new("RGB", (480, 120), (26, 46, 92))
    ImageDraw.Draw(im).ellipse((20, 20, 100, 100), fill="white")
    im.save(logo, "PNG")
    logo.seek(0)
    c.drawImage(ImageReader(logo), W - 200, H - 90, 160, 40)
    y = H - 120
    header(c, y)
    y -= 20
    row(c, y, "07/02", "PAYROLL DEPOSIT EXAMPLE CO", inn="2,400.00", bal="3,400.00"); y -= 16
    img, w, h = row_picture("07/10", "OVERDRAFT ITEM FEE", out="35.00", bal="3,365.00")
    c.drawImage(img, 35, y - 4, w, h); y -= 16
    row(c, y, "07/12", "UTILITY PAYMENT 5521", out="112.35", bal="3,252.65"); y -= 16
    img, w, h = row_picture("07/29", "SAFE DEPOSIT BOX FEE", out="30.00", bal="3,222.65")
    c.drawImage(img, 35, y - 4, w, h); y -= 16
    row(c, y, "07/30", "COFFEE HOUSE 77", out="4.75", bal="3,217.90"); y -= 24
    c.drawString(COLS["desc"], y, "Ending balance 3,217.90")
    c.save()


def duplicate_lines():
    c = new("03-duplicate-lines.pdf")
    y = H - 120
    header(c, y)
    y -= 20
    row(c, y, "07/02", "PAYROLL DEPOSIT EXAMPLE CO", inn="2,400.00", bal="3,400.00"); y -= 16
    row(c, y, "07/20", "ATM WITHDRAWAL MAIN ST", out="80.00", bal="3,320.00"); y -= 16
    row(c, y, "07/20", "ATM WITHDRAWAL MAIN ST", out="80.00", bal="3,240.00"); y -= 16
    # a row drawn twice in the same place to look bold (one transaction)
    row(c, y, "07/24", "RENT PAYMENT", out="1,200.00", bal="2,040.00")
    row(c, y, "07/24", "RENT PAYMENT", out="1,200.00", bal="2,040.00"); y -= 16
    row(c, y, "07/28", "BOOK STORE 19", out="23.10", bal="2,016.90"); y -= 24
    c.drawString(COLS["desc"], y, "Ending balance 2,016.90")
    c.save()


def shaded_visible():
    bg = io.BytesIO()
    Image.new("RGB", (60, 80), (250, 248, 240)).save(bg, "PNG")
    bg.seek(0)
    c = new("04-shaded-visible.pdf", background=ImageReader(bg))
    y = H - 120
    header(c, y)
    y -= 20
    rows = [("07/02", "PAYROLL DEPOSIT EXAMPLE CO", "", "2,400.00", "3,400.00"),
            ("07/05", "GROCERY MARKET 0412", "86.40", "", "3,313.60"),
            ("07/12", "UTILITY PAYMENT 5521", "112.35", "", "3,201.25"),
            ("07/20", "COFFEE HOUSE 77", "4.75", "", "3,196.50")]
    for k, (d, desc, out, inn, bal) in enumerate(rows):
        if k % 2:  # striped band (painted before the text)
            c.setFillColorRGB(0.92, 0.94, 0.97)
            c.rect(35, y - 4, W - 70, 14, stroke=0, fill=1)
        c.setFillColorRGB(*((0.45, 0.45, 0.45) if k == 2 else (0, 0, 0)))  # the third row is grey
        row(c, y, d, desc, out, inn, bal)
        if k == 1:  # a see-through highlight painted after the text
            c.saveState()
            c.setFillColorRGB(1, 0.95, 0.2)
            c.setFillAlpha(0.35)
            c.rect(35, y - 4, W - 70, 14, stroke=0, fill=1)
            c.restoreState()
        y -= 16
    c.setFillColorRGB(0, 0, 0)
    y -= 8
    c.drawString(COLS["desc"], y, "Ending balance 3,196.50")
    c.save()



def header_names(c, y, names):
    """Same look as header(), with other column names (statements from outside the US)"""
    c.setFillColorRGB(*NAVY)
    c.rect(35, y - 4, W - 70, 16, stroke=0, fill=1)
    c.setFillColorRGB(1, 1, 1)
    c.setFont("Helvetica-Bold", 9)
    c.drawString(COLS["date"], y, names[0])
    c.drawString(COLS["desc"], y, names[1])
    for key, name in zip(("out", "in", "bal"), names[2:]):
        if name:
            c.drawRightString(COLS[key], y, name)
    c.setFillColorRGB(0, 0, 0)


def uk_paid_out_in():
    # UK layout: "Paid out" and "Paid in" columns, dates like "02 Jul 26", no £ sign
    c = new("05-uk-paid-out-in.pdf", title="Example High Street Bank")
    y = H - 120
    header_names(c, y, ["Date", "Description", "Paid out", "Paid in", "Balance"])
    y -= 20
    for d, desc, out, inn, bal in [("02 Jul 26", "SALARY EXAMPLE LTD", "", "2,400.00", "3,400.00"),
                                   ("05 Jul 26", "CORNER SHOP 118", "86.40", "", "3,313.60"),
                                   ("12 Jul 26", "ELECTRIC CO DD", "112.35", "", "3,201.25"),
                                   ("20 Jul 26", "REFUND ONLINE SHOP", "", "15.00", "3,216.25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()


def amount_cr_dr():
    # One Amount column with CR / DR after the number, and CR after the balance
    c = new("06-amount-cr-dr.pdf", title="Example Harbour Bank")
    y = H - 120
    header_names(c, y, ["Date", "Transaction details", "", "Amount", "Balance"])
    y -= 20
    for d, desc, amt, bal in [("02/07/2026", "SALARY EXAMPLE PTY LTD", "2,400.00 CR", "3,400.00 CR"),
                              ("05/07/2026", "CORNER STORE 118", "86.40 DR", "3,313.60 CR"),
                              ("12/07/2026", "ELECTRICITY DIRECT DEBIT", "112.35 DR", "3,201.25 CR"),
                              ("20/07/2026", "REFUND ONLINE STORE", "15.00 CR", "3,216.25 CR")]:
        row(c, y, d, desc, "", amt, bal)
        y -= 16
    c.save()


def es_cargo_abono():
    # Spanish column names (Cargo / Abono), decimal commas
    c = new("07-es-cargo-abono.pdf", title="Banco de Ejemplo")
    y = H - 120
    header_names(c, y, ["Fecha", "Concepto", "Cargo", "Abono", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("02/07/2026", "NOMINA EJEMPLO SL", "", "2.400,00", "3.400,00"),
                                   ("05/07/2026", "TIENDA 118", "86,40", "", "3.313,60"),
                                   ("12/07/2026", "RECIBO LUZ", "112,35", "", "3.201,25"),
                                   ("20/07/2026", "DEVOLUCION TIENDA", "", "15,00", "3.216,25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()


def es_importe():
    # Spanish, one signed Importe column (money out is negative), decimal commas, an opening-balance line
    c = new("08-es-importe.pdf", title="Banco de Ejemplo")
    y = H - 120
    header_names(c, y, ["Fecha", "Concepto", "", "Importe", "Saldo"])
    y -= 20
    c.drawString(COLS["desc"], y, "Saldo anterior")
    c.drawRightString(COLS["bal"], y, "1.000,00")
    y -= 16
    for d, desc, amt, bal in [("02/07/2026", "NOMINA EJEMPLO SL", "2.400,00", "3.400,00"),
                              ("05/07/2026", "TIENDA 118", "-86,40", "3.313,60"),
                              ("12/07/2026", "RECIBO LUZ", "-112,35", "3.201,25"),
                              ("20/07/2026", "DEVOLUCION TIENDA", "15,00", "3.216,25")]:
        row(c, y, d, desc, "", amt, bal)
        y -= 16
    c.save()


def de_soll_haben():
    # German column names (Soll / Haben): not known to the PDF reader yet, so it must be refused with a clear message
    c = new("09-de-soll-haben.pdf", title="Beispielbank")
    y = H - 120
    header_names(c, y, ["Buchungstag", "Verwendungszweck", "Soll", "Haben", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("02.07.2026", "GEHALT BEISPIEL GMBH", "", "2.400,00", "3.400,00"),
                                   ("05.07.2026", "LADEN 118", "86,40", "", "3.313,60")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()


def fr_debit_credit():
    # French column names (Débit / Crédit), decimal commas, an "Ancien solde" line
    c = new("10-fr-debit-credit.pdf", title="Banque Exemple")
    y = H - 120
    header_names(c, y, ["Date", "Libellé", "Débit", "Crédit", "Solde"])
    y -= 20
    c.drawString(COLS["desc"], y, "Ancien solde")
    c.drawRightString(COLS["bal"], y, "1 000,00")
    y -= 16
    for d, desc, out, inn, bal in [("02/07/2026", "VIR SALAIRE EXEMPLE SA", "", "2 400,00", "3 400,00"),
                                   ("05/07/2026", "CB BOULANGERIE 118", "86,40", "", "3 313,60"),
                                   ("12/07/2026", "PRLV ELECTRICITE", "112,35", "", "3 201,25"),
                                   ("20/07/2026", "REMBOURSEMENT BOUTIQUE", "", "15,00", "3 216,25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()


def it_dare_avere():
    # Italian column names (Dare / Avere), decimal commas, a "Saldo iniziale" line
    c = new("11-it-dare-avere.pdf", title="Banca Esempio")
    y = H - 120
    header_names(c, y, ["Data", "Descrizione", "Dare", "Avere", "Saldo"])
    y -= 20
    c.drawString(COLS["desc"], y, "Saldo iniziale")
    c.drawRightString(COLS["bal"], y, "1.000,00")
    y -= 16
    for d, desc, out, inn, bal in [("02/07/2026", "STIPENDIO ESEMPIO SRL", "", "2.400,00", "3.400,00"),
                                   ("05/07/2026", "NEGOZIO 118", "86,40", "", "3.313,60"),
                                   ("12/07/2026", "BOLLETTA LUCE", "112,35", "", "3.201,25"),
                                   ("20/07/2026", "RIMBORSO NEGOZIO", "", "15,00", "3.216,25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()


def mx_retiros_depositos():
    # Column names common in Latin America (Retiros / Depósitos), decimal points, day-first dates
    c = new("12-mx-retiros-depositos.pdf", title="Banco de Ejemplo")
    y = H - 120
    header_names(c, y, ["Fecha", "Descripción", "Retiros", "Depósitos", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("02/07/2026", "DEPOSITO NOMINA", "", "2,400.00", "3,400.00"),
                                   ("05/07/2026", "TIENDA 118", "86.40", "", "3,313.60"),
                                   ("12/07/2026", "PAGO SERVICIO LUZ", "112.35", "", "3,201.25"),
                                   ("20/07/2026", "DEVOLUCION TIENDA", "", "15.00", "3,216.25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()

def de_buchungstag_touching():
    # German heading "Buchungstag" touching the next heading "Verwendungszweck" (no gap)
    c = new("13-de-buchungstag.pdf", title="Beispielbank")
    y = H - 120
    header_names(c, y, ["Buchungstag", "Verwendungszweck", "Soll", "Haben", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("02.07.2026", "GEHALT BEISPIEL GMBH", "", "2.400,00", "3.400,00"),
                                   ("05.07.2026", "LADEN 118", "86,40", "", "3.313,60")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()

def nl_af_bij():
    # Dutch column names (Af / Bij), decimal commas, day-first dates (dd-mm-yyyy)
    c = new("14-nl-af-bij.pdf", title="Voorbeeldbank")
    y = H - 120
    header_names(c, y, ["Datum", "Omschrijving", "Af", "Bij", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("02-07-2026", "SALARIS VOORBEELD BV", "", "2.400,00", "3.400,00"),
                                   ("05-07-2026", "WINKEL 118", "86,40", "", "3.313,60"),
                                   ("12-07-2026", "ENERGIE VOORBEELD", "112,35", "", "3.201,25"),
                                   ("20-07-2026", "TERUGBETALING WINKEL", "", "15,00", "3.216,25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()

def br_debito_credito():
    # Brazilian column names (Data / Histórico / Débito / Crédito), decimal commas
    c = new("15-br-debito-credito.pdf", title="Banco Exemplo")
    y = H - 120
    header_names(c, y, ["Data", "Histórico", "Débito", "Crédito", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("02/07/2026", "SALARIO EXEMPLO LTDA", "", "2.400,00", "3.400,00"),
                                   ("05/07/2026", "LOJA 118", "86,40", "", "3.313,60"),
                                   ("12/07/2026", "CONTA DE LUZ", "112,35", "", "3.201,25"),
                                   ("20/07/2026", "ESTORNO LOJA", "", "15,00", "3.216,25")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()

def pl_obciazenia_uznania():
    # Polish column names (Obciazenia / Uznania: the standard PDF font has no ą or ż, so they are left out), dd.mm.yyyy, "2 400,00"
    old = COLS["desc"]
    COLS["desc"] = 110  # "Data operacji" is wide
    try:
        c = new("16-pl-obciazenia-uznania.pdf", title="Bank Przykladowy")
        y = H - 120
        header_names(c, y, ["Data operacji", "Opis operacji", "Obciazenia", "Uznania", "Saldo"])
        y -= 20
        c.drawString(COLS["desc"], y, "Saldo poczatkowe")
        c.drawRightString(COLS["bal"], y, "1 000,00")
        y -= 16
        for d, desc, out, inn, bal in [("02.07.2026", "WYNAGRODZENIE PRZYKLAD", "", "2 400,00", "3 400,00"),
                                       ("05.07.2026", "SKLEP 118", "86,40", "", "3 313,60"),
                                       ("12.07.2026", "PRAD RACHUNEK", "112,35", "", "3 201,25"),
                                       ("20.07.2026", "ZWROT SKLEP", "", "15,00", "3 216,25")]:
            row(c, y, d, desc, out, inn, bal)
            y -= 16
        c.save()
    finally:
        COLS["desc"] = old


def sv_uttag_insattning():
    # Swedish column names (Uttag / Insättning): not read yet, used to check the message
    c = new("22-sv-uttag-insattning.pdf", title="Exempelbanken")
    y = H - 120
    header_names(c, y, ["Datum", "Text", "Uttag", "Insättning", "Saldo"])
    y -= 20
    for d, desc, out, inn, bal in [("2026-07-02", "LON EXEMPEL AB", "", "2 400,00", "3 400,00"),
                                   ("2026-07-05", "BUTIK 118", "86,40", "", "3 313,60")]:
        row(c, y, d, desc, out, inn, bal)
        y -= 16
    c.save()


def month_names(name, title, heads, dates):
    # Month-name dates (Italian, French, German). The dates are long, so the description column moves right
    old = COLS["desc"]
    COLS["desc"] = 130
    try:
        c = new(name, title=title)
        y = H - 120
        header_names(c, y, heads)
        y -= 20
        for d, (desc, out, inn, bal) in zip(dates, [("ENTRATA ESEMPIO", "", "2.400,00", "3.400,00"),
                                                     ("SHOP 118", "86,40", "", "3.313,60"),
                                                     ("ENERGIA", "112,35", "", "3.201,25"),
                                                     ("RIMBORSO SHOP", "", "15,00", "3.216,25")]):
            row(c, y, d, desc, out, inn, bal)
            y -= 16
        c.save()
    finally:
        COLS["desc"] = old


def month_name_samples():
    month_names("17-it-month-names.pdf", "Banca Esempio", ["Data", "Descrizione", "Dare", "Avere", "Saldo"],
                ["02 LUG 2026", "05 lug 2026", "12 luglio 2026", "20 LUG 2026"])
    month_names("18-fr-month-names.pdf", "Banque Exemple", ["Date", "Libellé", "Débit", "Crédit", "Solde"],
                ["02 juil. 2026", "05 JUIL 2026", "12 juillet 2026", "20 juil. 2026"])
    month_names("19-de-month-names.pdf", "Beispielbank", ["Datum", "Verwendungszweck", "Soll", "Haben", "Saldo"],
                ["2. Juli 2026", "5. Juli 2026", "12. Juli 2026", "20. Juli 2026"])


def date_touching():
    # The date's right edge touches the description (narrow columns). pdf.js returns the date and description as one string
    from reportlab.pdfbase.pdfmetrics import stringWidth
    for name, dates, gap in [("20-date-touching.pdf", ["07/02/2026", "07/05/2026", "07/12/2026", "07/20/2026"], 0),
                             ("21-date-touching-month.pdf", ["02 Jul 2026", "05 Jul 2026", "12 Jul 2026", "20 Jul 2026"], 1)]:
        old = COLS["desc"]
        COLS["desc"] = COLS["date"] + max(stringWidth(d, "Helvetica", 9) for d in dates) + gap
        try:
            c = new(name)
            y = H - 120
            header(c, y)
            y -= 20
            for d, (desc, out, inn, bal) in zip(dates, [("PAYROLL EXAMPLE CO", "", "2,400.00", "3,400.00"),
                                                         ("07/04 CARD PURCHASE SHOP 118", "86.40", "", "3,313.60"),
                                                         ("ELECTRIC", "112.35", "", "3,201.25"),
                                                         ("REFUND SHOP", "", "15.00", "3,216.25")]):
                row(c, y, d, desc, out, inn, bal)
                y -= 16
            c.save()
        finally:
            COLS["desc"] = old


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    hidden_text()
    picture_rows()
    duplicate_lines()
    shaded_visible()
    uk_paid_out_in()
    amount_cr_dr()
    es_cargo_abono()
    es_importe()
    de_soll_haben()
    fr_debit_credit()
    it_dare_avere()
    mx_retiros_depositos()
    de_buchungstag_touching()
    nl_af_bij()
    br_debito_credito()
    pl_obciazenia_uznania()
    sv_uttag_insattning()
    month_name_samples()
    date_touching()
    print("wrote", sorted(p.name for p in OUT.glob("*.pdf")))
