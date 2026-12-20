import hashlib
import json
import subprocess
import sys
from decimal import Decimal
from pathlib import Path

from .domain import (
    Problem,
    active,
    blank,
    current,
    position,
    positions,
    prev,
    require,
    save_note,
    snapshot,
    stamp,
    state,
    totals,
    uid,
)
from .reader import MAX


def inspect(raw):
    require(len(raw) <= MAX, "Maksimal 5 MB.")
    try:
        p = subprocess.run(
            [sys.executable, "-m", "backend.reader"],
            cwd=Path(__file__).parent.parent,
            input=raw,
            capture_output=True,
            timeout=8,
            check=True,
        )
        return dict(json.loads(p.stdout), fingerprint=hashlib.sha256(raw).hexdigest())
    except Exception:
        raise Problem(
            "XLSX ditolak. Periksa format satu lembar, penanda tabel, ukuran, makro dan tautan eksternal."
        )


def plan(c, book, b, apply=False):
    old = state(c)
    seen = {
        tuple(change)
        for (mapping_json,) in c.execute(
            "select mapping from batches where fingerprint=? and undone=0",
            (book["fingerprint"],),
        )
        for change in json.loads(mapping_json)["touched"]
    }
    batch = uid()
    c.execute(
        "insert into batches values(?,?,?, ?,0)",
        (batch, book["fingerprint"], stamp(), "{}"),
    )
    mapping = b["mapping"]
    targets = {}
    ps = {p["id"]: p for p in positions(c)}
    created = []
    for key, s in book["sources"].items():
        dest = mapping[key]
        if dest in ps:
            require(ps[dest]["kind"] == s["kind"])
            pid = dest
        elif dest in targets:
            pid = targets[dest]
            require(ps[pid]["kind"] == s["kind"])
        else:
            require(dest == key, "Pilih tujuan yang sudah dipetakan.")
            settings = b["new"][key]
            pid = position(
                c, dict(settings, id=None, kind=s["kind"], rank=len(ps) + 1), batch
            )

            ps[pid] = next(p for p in positions(c) if p["id"] == pid)
            created.append(pid)
        targets[key] = pid
    report = {}
    touched = []
    used = set()
    selected = b.get("selected", {})
    for m, item in book["items"].items():
        existing = old["months"].get(m, {})
        prior = existing.get("final") or existing.get("draft")
        note = item["note"]
        if note.strip() == "-" and m not in b.get("keep", []):
            note = ""
        collision = bool(note and existing.get("note") and existing["note"] != note)
        issues = item["issues"].copy()
        incoming = {}
        decision = selected.get(m)
        for key in targets:
            if not key.startswith(m[:4]) or not item["values"]:
                continue
            pid = targets[key]
            value = item["values"].get(key)
            if not active(ps[pid], m):
                if value is not None:
                    issues.append(key + " di luar masa aktif")
                continue
            if pid in incoming:
                issues.append(key + " tujuan ganda")
            incoming[pid] = dict(blank(ps[pid], m), value=value)
        rows = (
            {
                p["id"]: incoming.get(p["id"], blank(p, m))
                for p in ps.values()
                if active(p, m)
            }
            if item["values"]
            else {}
        )
        previous = prev(m)
        base = (old["months"].get(previous, {}).get("final") or {}).get("net")
        if (
            previous in report
            and report[previous]["ready"]
            and selected.get(previous) == "final"
        ):
            base = report[previous]["total"]["net"]
        confirmed = bool(b.get("noDebt"))
        total = totals(list(rows.values()), confirmed, base)
        diff = {}
        for metric, x in item["controls"].items():
            y = total[metric]
            diff[metric] = (
                str(Decimal(y) - Decimal(x))
                if x is not None and y is not None
                else None
            )
        same = bool(
            prior
            and rows
            and {r["id"]: (r["value"], r["skip"]) for r in prior["rows"]}
            == {i: (r["value"], r["skip"]) for i, r in rows.items()}
        )
        write = bool(rows and not same and ("versions", m) not in seen)
        if write and existing.get("draft"):
            issues.append("Draf lokal aktif. Selesaikan dahulu.")
        ready = bool(
            write
            and not prior
            and total["complete"]
            and m < current()
            and not item["ongoing"]
            and not issues
            and diff
            and all(x is not None and Decimal(x) == 0 for x in diff.values())
        )
        addnote = bool(
            note and existing.get("note") != note and ("notes", m) not in seen
        )
        report[m] = dict(
            total=total,
            diff=diff,
            issues=issues,
            ready=ready,
            rows=list(rows.values()),
            collision=collision and addnote,
            write=write,
            addnote=addnote,
            skip=not write and not addnote,
        )
        if not apply or not decision:
            continue
        require(
            not issues and (write or addnote) and decision in ["draft", "final"],
            "Periksa konflik periode.",
        )
        require(
            decision != "final" or ready,
            "Pembanding atau kontrol belum cocok. Pilih draf.",
        )
        if write:
            used.update(rows)
            snapshot(
                c,
                m,
                dict(rows=rows, confirmed=confirmed),
                decision == "final",
                batch,
                "Koreksi melalui impor",
            )
            touched.append(["versions", m])
        if addnote:
            if collision:
                choice = b.get("notes", {}).get(m)
                require(
                    choice in ["old", "new", "both"],
                    "Pilih catatan yang dipertahankan.",
                )
                if choice == "old":
                    continue
                if choice == "both":
                    note = existing["note"] + "\n" + note
            save_note(c, m, note, batch)
            touched.append(["notes", m])
    for pid in created:
        if pid not in used:
            c.execute("delete from positions where id=?", (pid,))
        else:
            touched.append(["positions", pid])
    if apply:
        require(touched, "Tidak ada perubahan baru.")
        meta = dict(
            targets=targets,
            touched=touched,
            notes={
                m: old["months"][m]["note"]
                for table, m in touched
                if table == "notes" and m in old["months"]
            },
        )
        c.execute("update batches set mapping=? where id=?", (json.dumps(meta), batch))
    return report


def rollback(c, bid):
    row = c.execute(
        "select mapping from batches where id=? and undone=0", (bid,)
    ).fetchone()
    require(row)
    meta = json.loads(row[0])
    error = "Data hasil impor sudah berubah atau dipakai lagi. Pembatalan ditahan."
    for table, key in meta["touched"]:
        if table == "positions":
            require(
                not c.execute("select 1 from entries where pid=?", (key,)).fetchone(),
                error,
            )
            require(
                c.execute(
                    "delete from positions where id=? and batch=?", (key, bid)
                ).rowcount,
                error,
            )
        elif table == "notes":
            require(
                c.execute(
                    "delete from notes where m=? and batch=?", (key, bid)
                ).rowcount,
                error,
            )
            if meta["notes"].get(key):
                save_note(c, key, meta["notes"][key])
        elif table == "versions":
            require(
                not c.execute(
                    "select 1 from versions where m=? and batch is not ? and (n=0 or n>(select n from versions where m=? and batch=?))",
                    (key, bid, key, bid),
                ).fetchone(),
                error,
            )
            require(
                c.execute(
                    "delete from versions where m=? and batch=?", (key, bid)
                ).rowcount,
                error,
            )
    c.execute("update batches set undone=1 where id=?", (bid,))


def source_report(book):
    """Read-only reconciliation. No database or import batch is created."""
    months = {}
    for m, item in book["items"].items():
        sources = {key: s for key, s in book["sources"].items() if s["year"] == m[:4]}
        rows = [
            dict(
                id=k,
                alias=s["alias"],
                kind=s["kind"],
                value=item["values"].get(k),
                skip="",
                method="impor",
            )
            for k, s in sources.items()
        ]
        present = [row for row in rows if row["value"] is not None]
        previous = months.get(prev(m), {}).get("snapshot")
        result = None
        issues = list(item["issues"])
        if present and not issues:
            metrics = totals(present, True, previous["net"] if previous else None)
            result = dict(**metrics, rows=rows)
            result["complete"] = metrics["complete"] and len(present) == len(rows)
            for kind, field in (("A", "assets"), ("K", "debts")):
                if not any(r["kind"] == kind for r in present):
                    result[field] = None
            for metric, value in item["controls"].items():
                if (
                    value is None
                    or metrics[metric] is None
                    or Decimal(value) != Decimal(metrics[metric])
                ):
                    issues.append("Kontrol perlu ditinjau")
                    break
        if not present and not issues and item["note"].strip() in ("", "-"):
            continue
        label = (
            "Periksa"
            if issues
            else "Catatan"
            if not result
            else "Berjalan"
            if item["ongoing"]
            else "Parsial"
            if len(rows) != len(present)
            else "Cocok"
        )
        months[m] = dict(snapshot=result, label=label, note=item["note"], issues=issues)
    return dict(months=months, fingerprint=book["fingerprint"])
