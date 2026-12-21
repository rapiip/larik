import base64

import pytest

from backend import domain, drive_backup, update_backup, vault

from .test_resilience import invoke, open_store


def test_recover_from_drive_on_new_machine(tmp_path, monkeypatch):
    folder = tmp_path / "sync"
    monkeypatch.setattr(drive_backup, "folder", lambda: folder)
    first, password = open_store(tmp_path / "original")
    info = invoke(first, "drive", enable=True)["drive"]
    cloud = folder / info["profile"]
    month = "2020-01"
    pid = invoke(first, "position", start=month, kind="A", alias="Demo", rank=1)[
        "data"
    ]["positions"][0]["id"]
    draft = invoke(
        first,
        "save",
        m=month,
        rows={pid: dict(value="10")},
        confirmed=True,
        note="synthetic",
        flow="5",
    )["data"]["months"][month]["draft"]
    old = invoke(first, "final", m=month, id=draft["id"])["data"]["months"][month][
        "final"
    ]
    invoke(first, "revise", m=month, id=old["id"], changes={pid: "50"}, note="new")
    before = update_backup.protect(first.path)
    invoke(first, "correct", m=month, reason="testing")
    expected = invoke(first, "save", m=month, note="draft", flow="123")["data"]
    raw = (cloud / "terbaru.vault").read_bytes()
    assert (
        raw
        == first.file.read_bytes()
        == (first.path / "riwayat-lokal" / "terbaru.vault").read_bytes()
    )
    assert (cloud / before.name).read_bytes() == before.read_bytes()
    assert all(p.suffix == ".vault" for p in cloud.iterdir())
    first.lock()

    second, new_password = open_store(tmp_path / "fresh")
    args = dict(file=base64.b64encode(raw).decode(), password=password)
    with pytest.raises(domain.Problem):
        invoke(second, "verify", file=args["file"], password=new_password)
    preview = invoke(second, "verify", **args)
    assert preview["data"] == expected
    restored = invoke(second, "restore", hash=preview["hash"], **args)
    assert restored["data"] == expected
    second.lock()
    second.run("unlock", dict(password=new_password, setup=False), None)
    assert second.reply()["data"] == expected
    assert invoke(second, "drive", enable=True)["drive"]["profile"] != info["profile"]
    assert (cloud / "terbaru.vault").read_bytes() == raw
    second.lock()


def test_offline_retry_rotation_and_disable(tmp_path, monkeypatch):
    root = tmp_path / "drive"
    monkeypatch.setattr(drive_backup, "folder", lambda: root)
    store, pw = open_store(tmp_path / "local")
    config = invoke(store, "drive", enable=True)["drive"]
    dest = root / config["profile"]
    other = dest / "other.vault"
    other.write_bytes(b"ignored")
    for i in range(13):
        invoke(store, "save", m="2020-02", note=str(i))
    assert len(list(dest.glob("versi-*.vault"))) == 10
    assert len(list((store.path / "riwayat-lokal").glob("versi-*.vault"))) == 10
    assert len(list(dest.glob("bulan-*.vault"))) == 1
    assert other.read_bytes() == b"ignored"
    unavailable = tmp_path / "unavailable"
    unavailable.write_text("unavailable")
    monkeypatch.setattr(drive_backup, "folder", lambda: unavailable)
    saved = invoke(store, "save", m="2020-02", note="offline")
    assert saved["drive"]["pending"]
    raw = store.file.read_bytes()
    assert raw == (store.path / "riwayat-lokal" / "terbaru.vault").read_bytes()
    store.lock()
    monkeypatch.setattr(drive_backup, "folder", lambda: root)
    store.retry_at = 0
    store.retry_drive()
    assert store.drive["checked"] and (dest / "terbaru.vault").read_bytes() == raw
    db, _, _ = vault.unpack(raw, pw)
    assert domain.state(db) == saved["data"]
    db.close()
    store.run("unlock", dict(password=pw, setup=False), None)
    assert invoke(store, "drive", enable=False)["drive"] is None
    invoke(store, "save", m="2020-02", note="disabled")
    assert (dest / "terbaru.vault").read_bytes() == raw
    store.lock()


def test_direct_drive_reconnect_and_account_switch(tmp_path):
    drive = tmp_path / "My Drive"
    drive.mkdir()
    store, _ = open_store(tmp_path / "windows")
    result = invoke(store, "drive", enable=True, parent=str(drive))["drive"]
    assert result["direct"]
    dest = drive / "Larik-Drive" / result["profile"]
    assert (dest / "terbaru.vault").read_bytes() == store.file.read_bytes()
    offline = tmp_path / "original-drive"
    drive.rename(offline)
    drive.mkdir()
    saved = invoke(store, "save", m="2024-02", note="pending")
    assert saved["drive"]["pending"] and not list(drive.iterdir())
    assert (
        store.path / "riwayat-lokal" / "terbaru.vault"
    ).read_bytes() == store.file.read_bytes()
    drive.rmdir()
    offline.rename(drive)
    store.retry_at = 0
    store.retry_drive()
    assert (dest / "terbaru.vault").read_bytes() == store.file.read_bytes()
    store.lock()
