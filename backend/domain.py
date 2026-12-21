import re
from datetime import UTC, datetime, timedelta
from decimal import ROUND_HALF_UP, Decimal, localcontext
from uuid import uuid4


class Problem(Exception):
    pass


def require(condition, msg="Masukan tidak sah. Periksa kembali."):
    if not condition:
        raise Problem(msg)


def uid():
    return uuid4().hex


def stamp():
    return datetime.now(UTC).isoformat()


def current():
    return (datetime.now(UTC) + timedelta(hours=7)).strftime("%Y-%m")


def month(m):
    require(
        isinstance(m, str) and re.fullmatch(r"[12][0-9]{3}-(0[1-9]|1[0-2])", m),
        "Periksa bulan dan tahun.",
    )
    return m


def prev(m):
    y, n = map(int, m.split("-"))
    return f"{y - 1}-12" if n == 1 else f"{y}-{n - 1:02}"


def clean(s, size=100):
    require(
        isinstance(s, str) and 0 < len(s.strip()) <= size, "Lengkapi nama atau alasan."
    )
    return s.strip()


def amount(s):
    if s is None or s == "":
        return None
    require(
        isinstance(s, str) and re.fullmatch("[0-9]{1,18}", s),
        "Gunakan rupiah bulat positif atau nol, maksimal 18 digit.",
    )
    return int(s)


def percent(v):
    return format(v.quantize(Decimal(".01"), rounding=ROUND_HALF_UP), "f").replace(
        "-0.00", "0.00"
    )


def totals(rows, confirmed, base=None):
    sums = {"A": 0, "K": 0}
    done = 0
    for r in rows:
        value = amount(r["value"])
        if value is not None:
            sums[r["kind"]] += value
        if value is not None or r["skip"]:
            done += 1
    complete = (
        done == len(rows)
        and any(r["kind"] == "A" and r["value"] is not None for r in rows)
        and (confirmed or any(r["kind"] == "K" for r in rows))
    )
    net = sums["A"] - sums["K"]
    delta = rate = None
    if complete and base is not None:
        delta = str(net - int(base))
        if int(base):
            with localcontext() as ctx:
                ctx.prec = 52
                rate = percent(Decimal(delta) * 100 / Decimal(base))
    return dict(
        assets=str(sums["A"]),
        debts=str(sums["K"]),
        net=str(net),
        delta=delta,
        rate=rate,
        done=done,
        complete=bool(complete),
    )


def positions(c):
    result = []
    for p in c.execute("select * from positions order by rank,rowid"):
        labels = dict(
            c.execute(
                "select since,alias from labels where pid=? order by since", (p["id"],)
            )
        )
        result.append(
            dict(
                p,
                labels=labels,
                currency="USD"
                if c.execute(
                    "select 1 from currencies where pid=?", (p["id"],)
                ).fetchone()
                else "IDR",
            )
        )
    return result


def active(p, m):
    return p["start"] <= m and (not p["end"] or m <= p["end"])


def alias(p, m):
    return p["labels"][
        max((k for k in p["labels"] if k <= m), default=min(p["labels"]))
    ]


def blank(p, m):
    return dict(
        id=p["id"],
        kind=p["kind"],
        currency=p.get("currency", "IDR"),
        alias=alias(p, m),
        value=None,
        skip="",
        method="ketik",
    )


def entries(c, vid):
    return {
        r["id"]: dict(r)
        for r in c.execute(
            "select e.pid as id, kind, alias,cast(amount as text) as value,skip,method,case when u.pid is null then 'IDR' else 'USD' end currency, cents, rate as fx from entries e join positions on e.pid=id left join currencies u on u.pid=e.pid left join fx f on f.vid=e.vid and f.pid=e.pid where e.vid=? order by e.rowid",
            (vid,),
        )
    }


def state(c):
    ps = positions(c)
    months = {}
    details = {r["vid"]: r for r in c.execute("select * from version_details")}
    flows = dict(c.execute("select m,amount from flows"))
    for (m,) in c.execute("select m from months order by m"):
        note = c.execute("select body,saved from notes where m=?", (m,)).fetchone()
        item = dict(
            note=note[0] if note else "",
            updated=note[1] if note else None,
            versions=[],
            flow=flows.get(m),
            draft=None,
            final=None,
        )
        base = (months.get(prev(m), {}).get("final") or {}).get("net")
        for v in c.execute("select * from versions where m=? order by n", (m,)):
            rows = entries(c, v["id"])
            data = (
                list(rows.values())
                if v["n"]
                else [
                    dict(rows.get(p["id"], blank(p, m)), alias=alias(p, m))
                    for p in ps
                    if active(p, m)
                ]
            )
            t = totals(data, v["confirmed"], base)
            require(not v["n"] or t["complete"], "Versi tidak konsisten.")
            snap = dict(v, rows=data, **t)
            if v["id"] in details:
                info = details[v["id"]]
                snap.update(note=info["note"], flow=info["flow"])
            if v["n"]:
                item["versions"].append(snap)
                item["final"] = snap
            else:
                item["draft"] = snap
        # The active version uses the live fields, including pre-upgrade data.
        if item["final"]:
            item["final"].update(note=item["note"], flow=item["flow"])
        if m in flows or (note and note[0]) or item["draft"] or item["final"]:
            months[m] = item
    return dict(
        positions=ps,
        months=months,
        now=current(),
        settings=dict(c.execute("select * from config").fetchone())
        | dict(c.execute("select k,v from preferences")),
        batches=[
            dict(r)
            for r in c.execute(
                "select id,created,undone from batches order by created desc"
            )
        ],
    )


def position(c, b, batch=None):
    start = month(b["start"])
    end = month(b["end"]) if b.get("end") else None
    require(not end or start <= end, "Akhir harus sesudah atau sama dengan awal.")
    pid = b.get("id") or uid()
    name = clean(b["alias"])
    rank = b["rank"]
    require(type(rank) is int and 0 <= rank <= 99999)
    since = month(b.get("since") or start)
    old = next((p for p in positions(c) if p["id"] == pid), None)
    if old:
        for (m,) in c.execute("select distinct m from versions where n>0"):
            require(
                bool(active(old, m)) == bool(active(dict(start=start, end=end), m)),
                "Masa aktif melintasi bulan final. Pertahankan rentang lama dan gunakan koreksi untuk pengecualian.",
            )
        for (m,) in c.execute(
            "select m from versions join entries on versions.id=vid where n=0 and pid=? and (amount is not null or skip!='')",
            (pid,),
        ):
            require(
                start <= m and (not end or m <= end),
                "Kosongkan keputusan di draf yang terdampak terlebih dahulu.",
            )
        c.execute(
            "update positions set start=?,end=?,rank=?,batch=null where id=?",
            (start, end, rank, pid),
        )
        if alias(old, since) == name:
            return pid
    else:
        require(not b.get("id") and b["kind"] in ["A", "K"])
        c.execute(
            "insert into positions values(?,?,?,?,?,?)",
            (pid, b["kind"], start, end, rank, batch),
        )
        if b.get("currency") == "USD":
            c.execute("insert into currencies values(?)", (pid,))
    c.execute("insert or replace into labels values(?,?,?)", (pid, since, name))
    return pid


def save_note(c, m, s, batch=None):
    require(isinstance(s, str) and len(s) <= 12000)
    c.execute("insert or ignore into months values(?)", (m,))
    c.execute("insert or replace into notes values(?,?,?,?)", (m, s, stamp(), batch))


def fields(b, old):
    note = b.get("note", old["note"])
    require(isinstance(note, str) and len(note) <= 12000)
    flow = amount(b.get("flow", old["flow"]))
    return dict(note=note, flow=None if flow is None else str(flow))


def apply_fields(c, m, info):
    save_note(c, m, info["note"])
    if info["flow"] is None:
        c.execute("delete from flows where m=?", (m,))
    else:
        c.execute("insert or replace into flows values(?,?)", (m, info["flow"]))


def snapshot(c, m, b, final=False, batch=None, reason="", preserve_labels=False):
    ps = [p for p in positions(c) if active(p, m)]
    if preserve_labels:
        by_pid = {p["id"]: p for p in ps}
        ps = [by_pid[k] for k in b["rows"]]
    dollars = []
    data = b["rows"]
    require(
        len(data) == len(ps) and set(data) == {p["id"] for p in ps},
        "Daftar pos berubah. Periksa kembali.",
    )
    rows = []
    for p in ps:
        r = data[p["id"]]
        val = amount(r["value"])
        if p["currency"] == "USD" and (val is not None or r.get("cents") is not None):
            cents, rate = amount(r.get("cents")), amount(r.get("fx"))
            require(
                cents is not None and rate and rate <= 10000000000,
                "Isi saldo USD dan kurs yang valid.",
            )
            val = amount(str((cents * rate + 500000) // 1000000))
            dollars.append((p["id"], str(cents), str(rate)))
        skip = clean(r["skip"], 300) if r.get("skip") else ""
        require(not skip or val is None)
        rows.append(
            dict(
                blank(p, m),
                value=str(val) if val is not None else None,
                skip=skip,
                method="impor"
                if batch
                else (
                    r["method"] if r.get("method") in ("salin", "impor") else "ketik"
                ),
            )
        )
    if preserve_labels:
        # A numeric revision retains the original labels and display order.
        by_id = {row["id"]: row for row in rows}
        rows = [dict(by_id[pid], alias=row["alias"]) for pid, row in data.items()]
    confirmed = b.get("confirmed") is True and not any(p["kind"] == "K" for p in ps)
    n = c.execute("select coalesce(max(n),0) from versions where m=?", (m,)).fetchone()[
        0
    ]
    d = c.execute("select reason from versions where m=? and n=0", (m,)).fetchone()
    if n:
        reason = clean(d[0] if d else reason, 300)
    if final:
        require(
            m < current() or (m == current() and b.get("early") is True),
            "Bulan belum berakhir.",
        )
        require(
            totals(rows, confirmed)["complete"],
            "Lengkapi keputusan untuk semua pos dan minimal satu nilai aset.",
        )
    # Freeze the previous final before replacing live fields. Older versions
    # without recorded text remain explicitly unknown.
    if final and n:
        c.execute(
            """
            insert or replace into version_details
            select v.id, coalesce(notes.body,''), flows.amount from versions v
            left join notes on notes.m=v.m left join flows on flows.m=v.m
            where v.m=? and v.n=?
        """,
            (m, n),
        )
    vid = uid()
    c.execute("insert or ignore into months values(?)", (m,))
    c.execute("delete from versions where m=? and n=0", (m,))
    c.execute(
        "insert into versions values(?,?,?,?,?,?,?)",
        (vid, m, n + 1 if final else 0, reason, confirmed, stamp(), batch),
    )
    c.executemany("insert into fx values(?,?,?,?)", [(vid, *r) for r in dollars])
    c.executemany(
        "insert into entries values(?,?,?,?,?,?)",
        [
            (vid, r["id"], r["alias"], amount(r["value"]), r["skip"], r["method"])
            for r in rows
        ],
    )
    return vid


def change(c, action, b):
    if action == "order":
        ids = b["ids"]
        require(
            len(ids) == len(set(ids)) and set(ids) == {p["id"] for p in positions(c)}
        )
        c.executemany("update positions set rank=? where id=?", enumerate(ids, 1))
        return
    if action == "position":
        return position(c, b)
    if action == "settings":
        require(b["timeout"] in (5, 10, 15, 30) and b["theme"] in ("light", "dark"))
        for key in ("target", "compact", "showFlow"):
            if key in b:
                if key == "target":
                    amount(b[key])
                else:
                    require(b[key] in ("yes", "no"))
                c.execute(
                    "insert or replace into preferences values(?,?)", (key, b[key])
                )
        c.execute("update config set timeout=?,theme=?", (b["timeout"], b["theme"]))
        return
    m = month(b["m"])
    if action == "save":
        # Draft fields follow the draft when rows are replaced by autosave.
        draft = c.execute(
            """
            select v.id, d.note, d.flow from versions v
            left join version_details d on d.vid=v.id where v.m=? and v.n=0
        """,
            (m,),
        ).fetchone()
        editing = c.execute("select 1 from versions where m=? and n>0", (m,)).fetchone()
        vid = snapshot(c, m, b) if "rows" in b else draft and draft["id"]
        require(not editing or vid, "Pilih Edit bulan sebelum menyimpan perubahan.")
        if editing and vid:
            if "note" in b or "flow" in b or (draft and draft["note"] is not None):
                old = (
                    draft
                    if draft and draft["note"] is not None
                    else state(c)["months"][m]
                )
                info = fields(b, old)
                c.execute(
                    "insert or replace into version_details values(?,?,?)",
                    (vid, info["note"], info["flow"]),
                )
        elif "note" in b or "flow" in b:
            old = state(c)["months"].get(m, dict(note="", flow=None))
            apply_fields(c, m, fields(b, old))
        return
    item = state(c)["months"][m]
    if action == "deleteMonth":
        require(b.get("confirm") == m)
        for table in ("versions", "notes", "months"):
            c.execute(f"delete from {table} where m=?", (m,))
    elif action == "recoverVersion":
        require(not item["draft"] and item["final"])
        source = next((v for v in item["versions"][:-1] if v["id"] == b["id"]), None)
        require(source)
        snapshot(
            c,
            m,
            dict(
                rows={r["id"]: r for r in source["rows"]},
                confirmed=bool(source["confirmed"]),
                early=True,
            ),
            True,
            reason=f"Pulihkan versi {source['n']}",
            preserve_labels=True,
        )
        if "note" in source:
            apply_fields(c, m, source)
    elif action == "revise":
        old = item["final"]
        require(
            old and not item["draft"] and old["id"] == b["id"],
            "Versi berubah atau ada draf. Buka kembali bulan ini.",
        )
        rows = {r["id"]: dict(r) for r in old["rows"]}
        changes = b["changes"]
        info = fields(b, item)
        require(isinstance(changes, dict) and changes.keys() <= rows.keys())
        require(changes or info != fields({}, item))
        for pid, raw in changes.items():
            row = rows[pid]
            if row["currency"] == "USD":
                require(isinstance(raw, dict) and row["value"] is not None)
                require(amount(raw["cents"]) is not None and amount(raw["fx"]))
                require((row["cents"], row["fx"]) != (raw["cents"], raw["fx"]))
                row.update(cents=raw["cents"], fx=raw["fx"], method="ketik")
                continue
            value = amount(raw)
            require(
                value is not None
                and row["value"] is not None
                and str(value) != row["value"],
                "Periksa perubahan nominal.",
            )
            row.update(value=str(value), method="ketik")
        snapshot(
            c,
            m,
            dict(rows=rows, confirmed=bool(old["confirmed"]), early=True),
            final=True,
            reason="Edit bulan di Riwayat",
            preserve_labels=True,
        )
        if info != fields({}, item):
            apply_fields(c, m, info)
    elif action == "correct":
        require(item["final"] and not item["draft"])
        f = item["final"]
        rows = {r["id"]: r for r in f["rows"]}
        snapshot(
            c,
            m,
            dict(
                rows={
                    p["id"]: rows.get(p["id"], blank(p, m))
                    for p in positions(c)
                    if active(p, m)
                },
                confirmed=bool(f["confirmed"]),
            ),
            reason=b["reason"],
        )
    elif action == "cancel":
        require(item["final"] and item["draft"])
        c.execute("delete from versions where m=? and n=0", (m,))
    elif action == "final":
        d = item["draft"]
        require(d and d["id"] == b["id"], "Draf berubah. Tinjau ulang.")
        snapshot(
            c,
            m,
            dict(
                rows={r["id"]: r for r in d["rows"]},
                confirmed=bool(d["confirmed"]),
                early=b.get("early") is True or bool(item["final"]),
            ),
            True,
        )
        if "note" in d:
            apply_fields(c, m, d)
    else:
        raise Problem("Aksi tidak tersedia.")
