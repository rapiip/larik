"""Read only the supported OOXML subset. Never calculate formulas."""

import io
import json
import re
import sys
import zipfile
from decimal import Decimal

from defusedxml.ElementTree import fromstring

from .domain import month, percent, require

MONTHS = [
    "januari",
    "februari",
    "maret",
    "april",
    "mei",
    "juni",
    "juli",
    "agustus",
    "september",
    "oktober",
    "november",
    "desember",
]
MAX = 5 * 1024 * 1024


def period(y, s):
    found = re.findall(r"\b(" + "|".join(MONTHS) + r")\b", s.lower())
    require(len(found) == 1)
    return month(f"{y}-{MONTHS.index(found[0]) + 1:02}")


def cells(file):
    require(len(file) <= MAX and file.startswith(b"PK"))
    z = zipfile.ZipFile(io.BytesIO(file))
    names = z.namelist()
    require(
        len(names) == len(set(names)) < 400
        and sum(i.file_size for i in z.infolist()) <= 20 * 1024**2
    )
    for name in names:
        low = name.lower()
        require(
            not any(
                s in low
                for s in (
                    "vba",
                    "external",
                    "connections",
                    "embedding",
                    "activex",
                    ".bin",
                    "querytable",
                )
            )
        )
        if low.endswith(".rels") or low == "[content_types].xml":
            raw = z.read(name)
            require(b"macroenabled" not in raw.lower())
            for r in fromstring(raw):
                require(
                    r.get("TargetMode", "").lower() != "external"
                    and "://" not in r.get("Target", "")
                )
    sheets = [n for n in names if re.fullmatch(r"xl/worksheets/sheet\d+\.xml", n)]
    require(len(sheets) == 1)

    def string(node):
        return "".join(t.text or "" for t in node.iter() if t.tag.endswith("}t"))

    strings = (
        [string(i) for i in fromstring(z.read("xl/sharedStrings.xml"))]
        if "xl/sharedStrings.xml" in names
        else []
    )
    out = {}
    for cell in fromstring(z.read(sheets[0])).findall(".//{*}c"):
        addr = cell.attrib["r"]
        value = cell.findtext("{*}v") or ""
        t = cell.get("t", "n")
        formula = cell.find("{*}f") is not None
        if t == "s":
            value = strings[int(value)]
        if t == "inlineStr":
            value = string(cell)
        if not value and not formula:
            continue
        require(
            re.fullmatch("[A-Q][1-9][0-9]{0,2}", addr)
            and addr not in out
            and len(value) <= 12000
        )
        out[addr] = (value, t, formula)
    return out


def parse(file):
    data = cells(file)

    def get(a):
        return data.get(a, ("", "n", False))

    def val(a):
        return get(a)[0]

    def label(i):
        return val("B" + str(i)).strip()

    headers = [
        i for i in range(1, 1000) if any(s in val(f"D{i}").lower() for s in MONTHS)
    ]
    require(0 < len(headers) <= 30)
    result = {}
    sources = {}
    for index, h in enumerate(headers):
        years = set(
            re.findall(
                r"\b[12]\d{3}\b",
                " ".join(
                    val(f"{col}{r}")
                    for col in "BCDEFGHIJKLMNO"
                    for r in range(max(1, h - 3), h)
                ),
            )
        )
        require(len(years) == 1)
        year = years.pop()
        stop = headers[index + 1] if index + 1 < len(headers) else 1000

        def marker(pattern, h=h, stop=stop):
            matches = [
                i
                for i in range(h + 1, stop)
                if re.search(pattern, label(i), re.IGNORECASE)
            ]
            require(len(matches) == 1)
            return matches[0]

        a = marker(r"^(?:grand\s*)?(?:total|jumlah)\s*(?:aset|assets?|aktiva|harta)")
        k = marker(
            r"^(?:grand\s*)?(?:total|jumlah)\s*(?:liabil|kewajiban|pasiva|[hu]tang|hutang|debts?)"
        )
        n = marker(
            r"^(?:total\s*)?(?:net\s*worth|kekayaan bersih|aset bersih|nilai bersih)"
        )
        require(h < a < k < n)
        cols = [col for col in "DEFGHIJKLMNO" if val(f"{col}{h}")]
        require(cols and cols == list("DEFGHIJKLMNO"[: len(cols)]))
        for col in "DEFGHIJKLMNO"[len(cols) :]:
            require(not any(val(f"{col}{i}") for i in range(h + 1, n + 1)))
        rows = {}
        for i in [*range(h + 1, a), *range(a + 1, k)]:
            name = label(i)
            if not any(f"{col}{i}" in data for col in cols) and (
                not name
                or re.fullmatch(
                    r"(kewajiban|liabilit\w*|debts?|[hu]tang|hutang|pasiva)",
                    name,
                    re.IGNORECASE,
                )
            ):
                continue
            require(not get("B" + str(i))[2] and len(name) <= 100)
            rows[i] = f"{year}-B{i}"
            if name:
                sources[rows[i]] = dict(
                    alias=name, kind="A" if i < a else "K", year=year
                )
        for col in cols:
            head = val(f"{col}{h}")
            m = period(year, head)
            require(m not in result)
            record = dict(
                values={},
                issues=[],
                controls={},
                ongoing=head.strip().lower() not in MONTHS,
                note="",
            )
            result[m] = record
            for i, key in rows.items():
                addr = f"{col}{i}"
                s, t, f = get(addr)
                if not s and not f:
                    continue
                if key not in sources:
                    record["issues"].append(addr + " tanpa nama pos")
                elif (
                    f
                    or t != "n"
                    or not re.fullmatch(
                        r"[0-9]{1,24}(?:\.[0-9]{1,24})?(?:[Ee][+-]?[0-9]{1,2})?", s
                    )
                    or Decimal(s) != Decimal(s).to_integral_value()
                    or Decimal(s) >= 10**18
                ):
                    record["issues"].append(addr + " perlu rupiah bulat, tanpa rumus")
                else:
                    record["values"][key] = str(int(Decimal(s)))
            if not record["issues"] and not record["values"]:
                continue
            for metric, i in zip(
                ("assets", "debts", "net", "delta", "rate"),
                [a, k, n, n + 1, n + 2],
                strict=True,
            ):
                if i >= stop:
                    continue
                addr = f"{col}{i}"
                s, t, f = get(addr)
                if not s:
                    if f or i <= n:
                        record["controls"][metric] = None
                elif t == "n" and re.fullmatch(
                    r"-?\d{1,22}(?:\.\d{1,24})?(?:[Ee][+-]?\d{1,2})?", s
                ):
                    d = Decimal(s)
                    record["controls"][metric] = (
                        percent(d * 100)
                        if metric == "rate"
                        else str(int(d))
                        if d == int(d)
                        else str(d)
                    )
                else:
                    record["controls"][metric] = None
        start = h - 2 if index == 0 else h + 1
        for i in range(start, min(start + 24, stop)):
            text, t, f = get(f"Q{i}")
            if not text and not f:
                continue
            require(not f and t in ("s", "inlineStr", "str"))
            m = period(year, val(f"P{i}"))
            item = result.setdefault(
                m, dict(values={}, issues=[], controls={}, ongoing=False, note="")
            )
            require(not item["note"])
            item["note"] = text
    items = {
        m: r
        for m, r in sorted(result.items())
        if r["values"] or r["issues"] or r["note"]
    }
    require(items)
    return dict(sources=sources, items=items)


if __name__ == "__main__":
    try:
        sys.stdout.buffer.write(
            json.dumps(parse(sys.stdin.buffer.read(MAX + 1))).encode()
        )
    except Exception:
        sys.exit(1)
