from io import BytesIO

from openpyxl import Workbook

from backend.reader import MONTHS


def sample(edit=None):
    w = Workbook()
    s = w.active
    s["F2"] = "Contoh 2022"
    s["B31"] = "Contoh 2023"
    for i, label in enumerate(MONTHS):
        s.cell(33, 4 + i, label.title() + (" on going" if i == 1 else ""))
        if i >= 5:
            s.cell(5, i - 1, label.title())
    for a, v in {
        "B6": "Kas",
        "B12": "Total Assets",
        "B14": "Pinjaman",
        "B17": "Total Liabilities",
        "B20": "Net Worth",
        "B34": "Dompet",
        "B44": "Total aset",
        "B46": "Kredit",
        "B50": "Total kewajiban",
        "B52": "Kekayaan bersih",
        "J6": 100,
        "J12": 100,
        "J14": 0,
        "J17": 0,
        "J20": 100,
        "D12": "=SUM(D6:D11)",
        "D34": 150,
        "D44": 150,
        "D46": 25,
        "D50": 25,
        "D52": 125,
        "E34": 0,
        "E44": "=SUM(E34:E43)",
        "P3": "Januari",
        "Q3": "Catatan sintetis",
        "P34": "Januari",
        "Q34": "Baris satu\nBaris dua",
    }.items():
        s[a] = v
    for r in ["B6:C6", "B34:C34", "P3:P4", "Q3:Q4"]:
        s.merge_cells(r)
    if edit:
        edit(s)
    buf = BytesIO()
    w.save(buf)
    return buf.getvalue()


if __name__ == "__main__":
    import sys

    sys.stdout.buffer.write(sample())
