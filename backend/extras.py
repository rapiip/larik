import calendar
import ctypes
import json
import os
import re
from datetime import date, datetime, timedelta, timezone
from decimal import ROUND_HALF_UP, Decimal
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from uuid import uuid4

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter

from . import domain as d


def rate(month):
    y, m = map(int, d.month(month).split("-"))
    today = datetime.now(timezone(timedelta(hours=7))).date()
    when = min(today, date(y, m, calendar.monthrange(y, m)[1]))
    d.require(
        when.year == y and when.month == m, "Kurs bulan mendatang belum tersedia."
    )
    try:
        with urlopen(
            f"https://api.frankfurter.dev/v2/rate/USD/IDR?date={when}", timeout=6
        ) as r:
            body = json.loads(r.read(4096), parse_float=Decimal)
        value = int((Decimal(body["rate"]) * 10000).quantize(1, rounding=ROUND_HALF_UP))
        d.require(
            body["base"] == "USD"
            and body["quote"] == "IDR"
            and 0 < value <= 10000000000
            and 0 <= (when - date.fromisoformat(body["date"])).days <= 7
        )
        return dict(fx=str(value), date=body["date"])
    except Exception:
        raise d.Problem("Kurs tidak tersedia. Isi kurs manual atau coba lagi.")


def protect(data, unwrap=False):
    class Blob(ctypes.Structure):
        _fields_ = [("size", ctypes.c_uint32), ("ptr", ctypes.c_void_p)]

    buf = ctypes.create_string_buffer(data)
    src = Blob(len(data), ctypes.addressof(buf))
    out = Blob()
    fn = (
        ctypes.windll.crypt32.CryptUnprotectData
        if unwrap
        else ctypes.windll.crypt32.CryptProtectData
    )
    if not fn(ctypes.byref(src), None, None, None, None, 1, ctypes.byref(out)):
        raise d.Problem("Akun Windows ini tidak dapat memproses pemulihan.")
    try:
        return ctypes.string_at(out.ptr, out.size)
    finally:
        ctypes.windll.kernel32.LocalFree(ctypes.c_void_p(out.ptr))


def atomic(path, raw):
    temp = path.with_name(uuid4().hex + ".tmp")
    try:
        with temp.open("xb") as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        temp.replace(path)
    finally:
        temp.unlink(missing_ok=True)


def folder(path):
    cfg = path / "backup-folder.txt"
    if not cfg.exists():
        return path
    result = Path(cfg.read_text(encoding="utf8"))
    d.require(
        result.is_absolute()
        and not str(result).startswith(chr(92) * 2)
        and result.is_dir()
        and not result.is_junction()
        and not result.is_symlink(),
        "Folder cadangan tidak tersedia.",
    )
    return result


def workbook(data):
    book = Workbook()
    summary = book.active
    summary.title = "Ringkasan"
    details = book.create_sheet("Pos dan versi")
    summary.append(
        [
            "Bulan",
            "Status",
            "Aset (Rp)",
            "Kewajiban (Rp)",
            "Bersih (Rp)",
            "Selisih (Rp)",
            "Perubahan (%)",
            "Dana masuk (Rp)",
            "Catatan",
        ]
    )
    details.append(
        [
            "Bulan",
            "Versi",
            "Disimpan",
            "Alasan",
            "Jenis",
            "Pos",
            "Rupiah",
            "USD",
            "Kurs",
            "Pengecualian",
        ]
    )

    def number(x):
        return int(x) if x is not None and len(str(x)) <= 15 else x

    for m, item in data["months"].items():
        v = item["final"] or item["draft"] or {}
        if not any(row["value"] is not None for row in v.get("rows", [])):
            v = {}
        summary.append(
            [
                m,
                "Dalam koreksi"
                if item["final"] and item["draft"]
                else "Tersimpan"
                if item["final"]
                else "Belum selesai"
                if item["draft"]
                else "Catatan",
                *[number(v.get(k)) for k in ("assets", "debts", "net", "delta")],
                float(v["rate"]) if v.get("rate") else None,
                number(item["flow"]),
                item["note"],
            ]
        )
        for snap in item["versions"] + ([item["draft"]] if item["draft"] else []):
            for r in snap["rows"]:
                details.append(
                    [
                        m,
                        snap["n"] or "Belum selesai",
                        snap["saved"],
                        snap["reason"],
                        "Aset" if r["kind"] == "A" else "Kewajiban",
                        r["alias"],
                        number(r["value"]),
                        str(Decimal(r["cents"]) / 100) if r.get("cents") else None,
                        str(Decimal(r["fx"]) / 10000) if r.get("fx") else None,
                        r["skip"],
                    ]
                )
    for sheet in book:
        sheet.freeze_panes = "C2"
        sheet.auto_filter.ref = sheet.dimensions
        for i in range(1, sheet.max_column + 1):
            sheet.column_dimensions[get_column_letter(i)].width = (
                34 if i in (3, 4, 6, 9) else 20
            )
        for row in sheet:
            for cell in row:
                if isinstance(cell.value, str):
                    cell.value = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", cell.value)
                    cell.data_type = "s"
                elif isinstance(cell.value, int):
                    cell.number_format = "#,##0"
                if cell.row == 1:
                    cell.font = Font(color="FFFFFF", bold=True)
                    cell.fill = PatternFill("solid", fgColor="104743")
    output = BytesIO()
    book.save(output)
    return output.getvalue()
