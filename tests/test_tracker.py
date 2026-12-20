import base64
import os
import sqlite3
from io import BytesIO
from zipfile import ZipFile

import pytest
from fastapi.testclient import TestClient

from backend import domain as d
from backend import imports, vault
from backend.server import app_for

from .fixture import sample


def add(c, kind="A", alias="Kas"):
    return d.position(c, dict(start="2020-01", kind=kind, rank=1, alias=alias))


def test_calendar_and_versions(monkeypatch):
    monkeypatch.setattr(d, "current", lambda: "2031-01")
    assert d.prev(d.current()) == "2030-12"
    c = vault.database()
    a, k = add(c), add(c, "K", "Cicilan")
    for m, x, y, delta, rate in [
        ("2029-12", 8000000, 2000000, None, None),
        ("2030-01", 8500000, 2000000, "500000", "8.33"),
        ("2030-02", 2000000, 2000000, "-6500000", "-100.00"),
        ("2030-03", 2000000, 2500000, "-500000", None),
        ("2030-04", 2400000, 2500000, "400000", "-80.00"),
        ("2030-06", 0, 0, None, None),
    ]:
        d.snapshot(
            c, m, dict(rows={a: dict(value=str(x)), k: dict(value=str(y))}), True
        )
        f = d.state(c)["months"][m]["final"]
        assert (f["delta"], f["rate"]) == (delta, rate)
    m = "2029-12"
    b = dict(m=m, reason="Koreksi uji")
    d.change(c, "correct", b)
    d.change(c, "cancel", b)
    assert d.state(c)["months"][m]["draft"] is None
    d.change(c, "correct", b)
    d.change(
        c, "save", dict(m=m, rows={a: dict(value="8250000"), k: dict(value="2000000")})
    )
    arg = dict(m=m, id=d.state(c)["months"][m]["draft"]["id"])
    d.change(c, "final", arg)
    with pytest.raises(d.Problem):
        d.change(c, "final", arg)
    out = d.state(c)["months"]
    assert len(out[m]["versions"]) == 2 and out["2030-01"]["final"]["rate"] == "4.00"


@pytest.mark.parametrize("value", ["-1", "1e5", "1.000", "2,5", "1" * 19, False, 1.1])
def test_input(value):
    with pytest.raises(d.Problem):
        d.amount(value)


def test_positions():
    c = vault.database()
    p = add(c)
    b = dict(rows={p: dict(value="0")}, confirmed=True)
    d.snapshot(c, "2020-01", b, True)
    d.position(
        c,
        dict(
            id=p, alias="Baru", start="2020-01", since="2020-02", end="2020-02", rank=2
        ),
    )
    pos = d.positions(c)[0]
    assert not d.active(pos, "2020-03") and d.alias(pos, "2020-02") == "Baru"
    assert d.state(c)["months"]["2020-01"]["final"]["rows"][0]["alias"] == "Kas"
    for data, m in [
        (b, d.current()),
        (dict(rows={p: dict(value=None)}), "2020-02"),
        (dict(rows={p: dict(value="0")}), "2020-02"),
    ]:
        with pytest.raises(d.Problem):
            d.snapshot(c, m, data, True)
    d.snapshot(c, "2020-02", dict(rows={p: dict(value=None, skip="Lewati")}))
    assert not d.state(c)["months"]["2020-02"]["draft"]["complete"]


def test_api(tmp_path, monkeypatch):
    app = app_for(tmp_path, 18764)
    host = "http://127.0.0.1:18764"
    pw = os.urandom(16).hex()
    with TestClient(app, base_url=host) as client:
        assert client.post("/api/status").status_code == 403
        client.headers.update({"Origin": host, "X-Larik": "local"})

        def post(a, **kw):
            return client.post("/api/" + a, json=kw)

        assert (
            client.post(
                "/api/status", json={}, headers={"Origin": "https://invalid.example"}
            ).status_code
            == 403
        )
        assert (
            client.post("/api/status", json={}, headers={"Host": "bad"}).status_code
            == 403
        )
        assert post("save").status_code == 401
        r = post("unlock", password=pw, setup=True)
        assert (
            r.status_code == 200
            and "HttpOnly" in r.headers["set-cookie"]
            and r.headers["cache-control"] == "no-store"
        )
        rev = r.json()["rev"]
        marker = "<b>private-marker</b>\nLine"
        m = "2021-10"
        saved = post("save", m=m, note=marker, rev=rev).json()
        assert saved["data"]["months"][m]["draft"] is None
        assert post("save", m=m, note="other", rev=rev).status_code == 409
        rev = saved["rev"]
        r = post("backup", rev=rev)
        blob = (tmp_path / r.json()["backups"][0]).read_bytes()
        for f in tmp_path.glob("*"):
            assert (
                marker.encode() not in f.read_bytes()
                and b"SQLite format" not in f.read_bytes()
            )
        with pytest.raises(sqlite3.DatabaseError):
            vault.database(blob)
        with monkeypatch.context() as mp:

            def broken(*a):
                raise OSError()

            mp.setattr(vault, "write", broken)
            assert post("save", rev=rev, m=m, note="lost").status_code == 503
            assert post("status").json()["rev"] == rev
        rev = post("save", m=m, note="changed", rev=rev).json()["rev"]
        for data, password in [(blob[:-1], pw), (blob, pw + "x")]:
            assert (
                post(
                    "restore",
                    rev=rev,
                    file=base64.b64encode(data).decode(),
                    password=password,
                ).status_code
                == 400
            )
            assert post("status").json()["rev"] == rev
        valid = dict(rev=rev, file=base64.b64encode(blob).decode(), password=pw)
        assert post("verify", **valid).json()["data"] == saved["data"]
        assert post("restore", **valid).json()["data"] == saved["data"]
        post("lock")
        assert post("unlock", password=pw + "!", setup=False).status_code == 400
        app.state.store.delay = 0
        assert post("unlock", password=pw, setup=False).json()["data"] == saved["data"]
        app.state.store.expiry = 0
        assert post("ping").status_code == 401


def options(book):
    return dict(
        mapping={k: k for k in book["sources"]},
        new={
            k: dict(start=v["year"] + "-01", end=v["year"] + "-12", alias=v["alias"])
            for k, v in book["sources"].items()
        },
        selected={
            "2022-01": "draft",
            "2022-12": "final",
            "2023-01": "final",
            "2023-02": "draft",
        },
    )


def test_import():
    book = imports.inspect(sample())
    assert list(book["items"]) == ["2022-01", "2022-12", "2023-01", "2023-02"]
    b = options(book)
    c = vault.database()
    report = imports.plan(c, book, b, True)
    assert report["2023-01"]["total"]["rate"] == "25.00"
    assert report["2023-02"]["diff"]["assets"] is None
    assert not report["2023-02"]["ready"]
    old = d.state(c)
    assert old["months"]["2022-01"]["note"] == "Catatan sintetis"
    assert old["months"]["2023-02"]["draft"]["rows"][0]["value"] == "0"
    c.commit()
    b["mapping"] = dict(
        zip(book["sources"], [p["id"] for p in d.positions(c)], strict=True)
    )
    with pytest.raises(d.Problem), c:
        imports.plan(c, book, b, True)
    assert d.state(c) == old
    bid = old["batches"][0]["id"]
    copy = vault.database(c.serialize())
    imports.rollback(copy, bid)
    assert not d.state(copy)["months"] and not d.positions(copy)
    d.save_note(c, "2023-01", "Baru")
    c.commit()
    with pytest.raises(d.Problem), c:
        imports.rollback(c, bid)
    assert d.state(c)["months"]["2023-01"]["note"] == "Baru"


def test_bad_controls():
    def edit(s):
        s["D44"] = 151
        s["E39"] = 10
        s["E34"] = "=2+2"
        s["B35"] = "Dompet"

    book = imports.inspect(sample(edit))
    b = options(book)
    b["selected"] = {}
    r = imports.plan(vault.database(), book, b)
    assert r["2023-01"]["diff"]["assets"] == "-1" and not r["2023-01"]["ready"]
    assert len(r["2023-02"]["issues"]) == 2


@pytest.mark.parametrize(
    "entry", ["vbaProject.bin", "xl/externalLinks/link.xml", "bad", "large"]
)
def test_archive(entry):
    f = BytesIO(sample())
    with ZipFile(f, "a") as z:
        z.writestr(entry, "x")
    with pytest.raises(d.Problem):
        imports.inspect(
            {"bad": b"bad", "large": bytes(6 * 1024**2)}.get(entry, f.getvalue())
        )


def test_revise_one_month():
    c = vault.database()
    a, k = add(c), add(c, "K", "Cicilan")
    for month in ("2021-01", "2021-02"):
        d.snapshot(
            c, month, dict(rows={a: dict(value="300"), k: dict(value="50")}), True
        )
    m = "2021-01"
    d.save_note(c, m, "Catatan")
    old = d.state(c)["months"][m]["final"]
    b = dict(m=m, id=old["id"], changes={a: "350"})
    for changes in ({}, {a: "300"}, {a: None}, {a: "abc"}, {"unknown": "2"}):
        with pytest.raises(d.Problem):
            d.change(c, "revise", dict(b, changes=changes))
    d.change(c, "revise", b)
    with pytest.raises(d.Problem):
        d.change(c, "revise", b)
    out = d.state(c)["months"]
    assert out[m]["versions"][0] == old and out[m]["note"] == "Catatan"
    assert out[m]["final"]["net"] == "300"
    assert out["2021-02"]["final"]["net"] == "250"
    assert out["2021-02"]["final"]["delta"] == "-50"
    d.change(c, "correct", dict(m=m, reason="Aktif"))
    with pytest.raises(d.Problem):
        d.change(c, "revise", dict(b, id=out[m]["final"]["id"], changes={a: "200"}))
