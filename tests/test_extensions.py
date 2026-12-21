import os
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook

from backend import domain as d
from backend import extras, vault
from backend.server import app_for


def test_usd_history_and_recovery():
    c = vault.database()
    p = d.position(
        c, dict(start="2020-01", kind="A", alias="USD", currency="USD", rank=1)
    )
    m = "2020-01"
    b = dict(rows={p: dict(value="0", cents="1250", fx="160005000")}, confirmed=True)
    d.snapshot(c, m, b, True)
    d.save_note(c, m, "=SUM(1,2)")
    old = d.state(c)["months"][m]["final"]
    assert old["net"] == "200006"
    d.change(
        c,
        "revise",
        dict(
            m=m,
            id=old["id"],
            changes={p: dict(cents="2000", fx="150000000")},
            note="kedua",
            flow="20000",
        ),
    )
    with pytest.raises(d.Problem):
        d.change(c, "save", dict(m=m, note="tanpa edit"))
    item = d.state(c)["months"][m]
    assert item["final"]["net"] == "300000" and item["versions"][0] == old
    d.change(c, "recoverVersion", dict(m=m, id=old["id"]))
    item = d.state(c)["months"][m]
    assert item["final"]["rows"] == old["rows"] and len(item["versions"]) == 3
    book = load_workbook(BytesIO(extras.workbook(d.state(c))))
    assert book.worksheets[0]["I2"].data_type == "s"
    assert book.worksheets[1].max_row == 4 and book.worksheets[1]["H2"].value == "12.5"
    d.change(c, "deleteMonth", dict(m=m, confirm=m))
    assert not d.state(c)["months"] and not c.execute("select * from fx").fetchall()


def test_order_and_early():
    c = vault.database()
    ids = [
        d.position(c, dict(start="2020-01", kind="A", alias=k, rank=i))
        for i, k in enumerate(["A", "B"])
    ]
    d.change(c, "order", dict(ids=ids[::-1]))
    assert [p["id"] for p in d.positions(c)] == ids[::-1]
    b = dict(rows={p: dict(value="0") for p in ids}, confirmed=True)
    with pytest.raises(d.Problem):
        d.snapshot(c, d.current(), b, True)
    d.snapshot(c, d.current(), dict(b, early=True), True)
    d.change(
        c,
        "settings",
        dict(timeout=10, theme="dark", target="2000000", compact="yes", showFlow="yes"),
    )
    assert d.state(c)["settings"]["target"] == "2000000"


def test_local_archives(tmp_path):
    url = "http://127.0.0.1:18764"
    password = os.urandom(12).hex()
    with TestClient(
        app_for(tmp_path, 18764),
        base_url=url,
        headers={"Origin": url, "X-Larik": "local"},
    ) as client:
        rev = ""

        def post(action, **params):
            nonlocal rev
            response = client.post("/api/" + action, json=dict(params, rev=rev))
            assert response.status_code == 200, response.text[:80]
            out = response.json()
            rev = out.get("rev", rev)
            return out

        post("unlock", password=password, setup=True)
        post("folder", path=str(tmp_path))
        p = post("position", start="2020-01", kind="A", alias="Kas", rank=1)["data"][
            "positions"
        ][0]["id"]
        m = "2020-01"
        draft = post("save", m=m, rows={p: dict(value="100")}, confirmed=True)["data"][
            "months"
        ][m]["draft"]
        out = post("final", m=m, id=draft["id"])
        name = "larik-terbaru.vault"
        assert name in out["backups"] and len(out["backups"]) == 2
        verified = post("verify", name=name, password=password)
        assert verified["data"]["months"][m]["final"]["net"] == "100"
        post("correct", m=m, reason="edit")
        post("save", m=m, note="New")
        after = post("restore", name=name, password=password, hash=verified["hash"])
        assert after["data"]["months"][m]["note"] == ""
        assert client.post("/api/excel", json={"rev": rev}).content.startswith(b"PK")


@pytest.mark.skipif(os.name != "nt", reason="Windows only")
def test_recovery(tmp_path, monkeypatch):
    import ctypes

    monkeypatch.setattr(ctypes.windll.user32, "MessageBoxW", lambda *args: 6)
    url = "http://127.0.0.1:18764"
    with TestClient(
        app_for(tmp_path, 18764),
        base_url=url,
        headers={"Origin": url, "X-Larik": "local"},
    ) as client:
        pw = os.urandom(10).hex()
        rev = client.post("/api/unlock", json=dict(password=pw, setup=True)).json()[
            "rev"
        ]
        rev = client.post(
            "/api/save", json=dict(m="2020-01", note="Test", rev=rev)
        ).json()["rev"]
        assert client.post(
            "/api/enableRecovery", json=dict(enable=True, password=pw, rev=rev)
        ).json()["recovery"]
        client.post("/api/lock", json={})
        res = client.post("/api/resetPassword", json=dict(password=pw + "2")).json()
        assert (
            not res["recovery"] and res["data"]["months"]["2020-01"]["note"] == "Test"
        )


def test_desktop_window_lifecycle(tmp_path, monkeypatch):
    from backend import desktop, server

    class Window:
        count = 0

        def poll(self):
            self.count += 1
            return 0 if self.count > 1 else None

    window = Window()
    monkeypatch.setattr(desktop, "launch", lambda port, profile: window)
    server.serve(tmp_path, 0, desktop=True)
    assert window.count == 2


def test_archive_failure_keeps_data(tmp_path, monkeypatch):
    from .test_resilience import invoke, open_store

    store, _ = open_store(tmp_path / "sample")
    p = invoke(store, "position", start="2020-01", kind="A", alias="Test", rank=1)[
        "data"
    ]["positions"][0]["id"]
    draft = invoke(
        store, "save", m="2020-01", rows={p: dict(value="550")}, confirmed=True
    )["data"]["months"]["2020-01"]["draft"]
    (store.path / "backup-folder.txt").write_text(str(tmp_path / "missing"))
    out = invoke(store, "final", m="2020-01", id=draft["id"])
    assert out["notice"] and out["data"]["months"]["2020-01"]["final"]["net"] == "550"


def test_monthly_retention_and_stale_preview(tmp_path, monkeypatch):
    from .test_resilience import invoke, open_store

    store, password = open_store(tmp_path / "archive")
    monkeypatch.setattr(d, "current", lambda: "2026-12")
    p = invoke(store, "position", start="2020-01", kind="A", alias="Kas", rank=1)[
        "data"
    ]["positions"][0]["id"]
    m = "2026-11"
    draft = invoke(store, "save", m=m, rows={p: dict(value="100")}, confirmed=True)[
        "data"
    ]["months"][m]["draft"]
    old = invoke(store, "final", m=m, id=draft["id"])["data"]["months"][m]["final"]
    archived = store.path / "larik-2026-12.vault"
    before = archived.read_bytes()
    preview = invoke(store, "verify", name="larik-terbaru.vault", password=password)
    monkeypatch.setattr(d, "current", lambda: "2027-01")
    revised = invoke(store, "revise", m=m, id=old["id"], changes={p: "120"})
    assert archived.read_bytes() == before
    assert set(revised["backups"]) == {
        "larik-2026-12.vault",
        "larik-2027-01.vault",
        "larik-terbaru.vault",
    }
    with pytest.raises(d.Problem):
        invoke(
            store,
            "restore",
            name="larik-terbaru.vault",
            password=password,
            hash=preview["hash"],
        )
    assert store.reply()["data"]["months"][m]["final"]["net"] == "120"
    store.lock()


def test_retire_and_backfill_preserves_closed_balances():
    c = vault.database()
    a = d.position(c, dict(start="2020-01", kind="A", alias="Kas", rank=1))
    b = d.position(c, dict(start="2020-01", kind="A", alias="Lama", rank=2))
    d.snapshot(
        c,
        "2020-01",
        dict(rows={a: dict(value="100"), b: dict(value="10")}, confirmed=True),
        True,
    )
    d.position(
        c, dict(id=b, start="2020-01", end="2020-01", kind="A", alias="Lama", rank=2)
    )
    d.snapshot(c, "2020-03", dict(rows={a: dict(value="180")}, confirmed=True), True)
    old = d.state(c)["months"]
    assert old["2020-03"]["final"]["delta"] is None
    d.snapshot(c, "2020-02", dict(rows={a: dict(value="120")}, confirmed=True), True)
    new = d.state(c)["months"]
    assert old["2020-01"] == new["2020-01"]
    assert new["2020-02"]["final"]["delta"] == "10"
    assert new["2020-03"]["final"]["delta"] == "60"
    assert new["2020-03"]["final"]["rows"] == old["2020-03"]["final"]["rows"]


def test_empty_draft_excel_and_zero():
    c = vault.database()
    p = d.position(c, dict(start="2020-01", kind="A", alias="Uji", rank=1))
    for m, x in [("2020-01", None), ("2020-02", "0")]:
        d.snapshot(c, m, dict(rows={p: dict(value=x)}, confirmed=True))
    sheet = load_workbook(BytesIO(extras.workbook(d.state(c)))).worksheets[0]
    assert sheet["E2"].value is None and sheet["E3"].value == 0


def test_month_fields_versions_and_archives(tmp_path):
    from .test_resilience import invoke, open_store

    store, pw = open_store(tmp_path / "combined")
    m = "2023-02"

    def run(action, **kw):
        return invoke(store, action, m=m, **kw)["data"]["months"][m]

    pid = invoke(store, "position", start=m, kind="A", alias="Tes", rank=1)["data"][
        "positions"
    ][0]["id"]
    draft = run(
        "save", rows={pid: dict(value="100")}, confirmed=True, note="awal", flow="50"
    )["draft"]
    first = run("final", id=draft["id"])["final"]
    run("correct", reason="edit")
    run("save", note="batal", flow="0")
    assert run("cancel")["note"] == "awal"
    run("correct", reason="edit")
    run("save", note="kedua", flow="")
    item = run("save", rows={pid: dict(value="200")}, confirmed=True)
    assert item["final"] == first and item["draft"]["note"] == "kedua"
    store.lock()
    store.run("unlock", dict(password=pw, setup=False), None)
    second = run("final", id=item["draft"]["id"])
    assert second["note"] == "kedua" and second["flow"] is None
    assert second["final"]["net"] == "200" and second["versions"][0] == first
    third = run("revise", id=second["final"]["id"], changes={}, note="teks")
    assert third["note"] == "teks" and len(third["versions"]) == 3
    for name in ("data.vault", "larik-terbaru.vault", f"larik-{d.current()}.vault"):
        db, _, _ = vault.unpack((store.path / name).read_bytes(), pw)
        assert d.state(db)["months"][m] == third
        db.close()
    restored = run("recoverVersion", id=first["id"])
    assert restored["note"] == "awal" and restored["flow"] == "50"
    assert (
        restored["final"]["net"] == "100"
        and restored["versions"][:-1] == third["versions"]
    )
    store.lock()


def test_legacy_month_without_version_details():
    db = vault.database()
    m = "2021-01"
    p = d.position(db, dict(start=m, kind="A", alias="Tes", rank=1))
    for value in ("100", "200"):
        d.snapshot(
            db,
            m,
            dict(rows={p: dict(value=value)}, confirmed=True),
            True,
            reason="edit",
        )
    d.save_note(db, m, "lama")
    db.execute("drop table version_details")
    migrated = vault.database(db.serialize())
    old = d.state(migrated)["months"][m]
    assert "note" not in old["versions"][0]
    d.change(
        migrated, "revise", dict(m=m, id=old["final"]["id"], changes={}, note="baru")
    )
    assert d.state(migrated)["months"][m]["versions"][:-1] == old["versions"]
    d.change(migrated, "recoverVersion", dict(m=m, id=old["versions"][0]["id"]))
    result = d.state(migrated)["months"][m]
    assert result["note"] == "baru" and result["final"]["net"] == "100"
