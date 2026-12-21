from pathlib import Path

import pytest

from backend import server
from backend import update_backup as updates

from .test_resilience import invoke, open_store


def release(root):
    for folder in ("backend", "dist"):
        (root / folder).mkdir()
    (root / "backend" / "server.py").write_text("v1")
    (root / "dist" / "index.html").write_text("v1")


def test_update_restore_and_restart(tmp_path):
    release(tmp_path)
    store, password = open_store(tmp_path / "private")
    month = "2024-01"
    expected = invoke(store, "save", m=month, note="synthetic")["data"]
    original = store.file.read_bytes()
    archive = updates.protect(store.path)
    assert archive.read_bytes() == original
    assert updates.protect(store.path, tmp_path) == archive
    invoke(store, "save", m=month, note="new")
    assert updates.protect(store.path, tmp_path) is None
    (tmp_path / "backend" / "server.py").write_text("v2")
    second = updates.protect(store.path, tmp_path)
    assert second != archive and second.read_bytes() == store.file.read_bytes()
    invoke(store, "save", m=month, note="next")
    (tmp_path / "dist" / "index.html").write_text("v2")
    third = updates.protect(store.path, tmp_path)
    assert third != second and third.read_bytes() == store.file.read_bytes()
    (store.path / "backup-folder.txt").write_text(str(tmp_path / "missing"))
    assert archive.name in store.reply()["backups"]
    args = dict(name=archive.name, password=password)
    preview = invoke(store, "verify", **args)
    assert preview["data"] == expected
    assert invoke(store, "restore", hash=preview["hash"], **args)["data"] == expected
    store.lock()


def test_rotation_is_scoped(tmp_path):
    assert updates.protect(tmp_path) is None
    other = [
        "manual.vault",
        "larik-terbaru.vault",
        "larik-2026-01.vault",
        "sebelum-update-pribadi.vault",
        "sebelum-edit-bulan-20261221090047.vault",
    ]
    for name in other:
        (tmp_path / name).write_bytes(b"untouched")
    active = tmp_path / "data.vault"
    saved = []
    for i in range(13):
        content = b"LARIK01" + bytes([i]) * 100
        active.write_bytes(content)
        saved.append(updates.protect(tmp_path))
        assert active.read_bytes() == content
    assert [a for a in saved if a.exists()] == saved[-10:]
    assert all((tmp_path / name).read_bytes() == b"untouched" for name in other)


def test_failed_copy_prevents_startup(tmp_path, monkeypatch):
    release(tmp_path)
    monkeypatch.setattr(server, "ROOT", tmp_path)
    active = tmp_path / "data.vault"
    active.write_bytes(b"LARIK01" + b"x" * 100)
    old = updates.protect(tmp_path, tmp_path)
    marker = tmp_path / "versi-aplikasi.sha256"
    before = marker.read_bytes()
    (tmp_path / "dist" / "index.html").write_text("changed")
    raw = b"LARIK01" + b"y" * 100
    active.write_bytes(raw)
    monkeypatch.setattr(server, "app_for", lambda *a, **kw: pytest.fail("started"))
    read = Path.read_bytes

    def mismatch(path):
        return b"broken" if path.suffix == ".tmp" else read(path)

    monkeypatch.setattr(Path, "read_bytes", mismatch)
    with pytest.raises(updates.UpdateError, match="Verifikasi"):
        server.serve(tmp_path, 18764)
    assert not list(tmp_path.glob("*.tmp"))
    assert active.read_bytes() == raw and marker.read_bytes() == before
    assert old.exists()
    monkeypatch.undo()
    assert updates.protect(tmp_path, tmp_path).read_bytes() == raw


def test_missing_or_invalid_vault(tmp_path, monkeypatch):
    active = tmp_path / "data.vault"
    active.write_bytes(b"bad")
    with pytest.raises(updates.UpdateError):
        updates.protect(tmp_path)
    active.write_bytes(b"LARIK01" + b"x" * 100)
    updates.protect(tmp_path)
    active.unlink()
    with pytest.raises(updates.UpdateError, match="hilang"):
        updates.protect(tmp_path)
    active.write_bytes(b"LARIK01" + b"y" * 100)

    def full(*args):
        raise OSError("disk full")

    monkeypatch.setattr(updates, "publish", full)
    with pytest.raises(updates.UpdateError):
        updates.protect(tmp_path)
    assert len(list(tmp_path.glob("sebelum-update-*.vault"))) == 1
