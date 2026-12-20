import base64
import os
from decimal import Decimal

import pytest

from backend import domain as d
from backend import imports, vault
from backend.server import Store

from .fixture import sample


def open_store(path):
    path.mkdir()
    store = Store(path)
    password = os.urandom(20).hex()
    store.run("unlock", dict(password=password, setup=True), None)
    return store, password


def invoke(store, action, **kw):
    return store.run(action, dict(rev=store.rev, **kw), store.token)


def test_restore_clean_profile(tmp_path):
    src, pw = open_store(tmp_path / "src")
    book = imports.inspect(sample())
    from .test_tracker import options

    args = options(book)
    invoke(src, "inspect", file=base64.b64encode(sample()).decode())
    args["fingerprint"] = src.book["fingerprint"]
    invoke(src, "preview", **args)
    saved = invoke(src, "apply", **args)
    assert (
        saved["backups"] and saved["data"]["months"]["2023-01"]["final"]["net"] == "125"
    )
    before = src.path / next(
        name for name in saved["backups"] if not name.startswith("larik-")
    )
    assert not d.state(vault.unpack(before.read_bytes(), pw)[0])["months"]
    r = invoke(src, "backup")
    blob = (src.path / r["backups"][0]).read_bytes()
    dst, new_pw = open_store(tmp_path / "dst")
    args = dict(file=base64.b64encode(blob).decode(), password=pw)
    assert invoke(dst, "verify", **args)["data"] == saved["data"]
    assert invoke(dst, "restore", **args)["data"] == saved["data"]
    dst.lock()
    dst.run("unlock", dict(password=new_pw, setup=False), None)
    assert dst.reply()["data"] == saved["data"]


def test_atomic_import_failure(tmp_path, monkeypatch):
    store, _ = open_store(tmp_path / "private")
    b = invoke(store, "inspect", file=base64.b64encode(sample()).decode())["book"]
    invoke(store, "discard")
    assert store.book is None and not store.reply()["data"]["months"]
    b = invoke(store, "inspect", file=base64.b64encode(sample()).decode())["book"]
    from .test_tracker import options

    args = dict(options(b), fingerprint=b["fingerprint"])
    original = store.file.read_bytes()

    def stop(*args, **kwargs):
        raise OSError()

    monkeypatch.setattr(imports, "snapshot", stop)
    with pytest.raises(OSError):
        invoke(store, "apply", **args)
    assert (
        not store.reply()["data"]["positions"] and store.file.read_bytes() == original
    )
    assert not store.reply()["data"]["months"]


def test_repeat_and_changed_source():
    from .test_tracker import options

    book = imports.inspect(sample())
    c = vault.database()
    args = options(book)
    imports.plan(c, book, args, True)
    c.commit()
    args.update(
        mapping=dict(
            zip(book["sources"], [p["id"] for p in d.positions(c)], strict=True)
        ),
        selected={},
    )
    for changed in (False, True):
        copy = vault.database(c.serialize())

        def edit(sheet, changed=changed):
            if changed:
                sheet["D34"] = 160

        other = imports.inspect(sample(edit))
        r = imports.plan(copy, other, args)
        assert [m for m, i in r.items() if not i["skip"]] == (
            ["2023-01"] if changed else []
        )
        if changed:
            assert r["2023-01"]["diff"]["net"] == "10" and not r["2023-01"]["ready"]


def test_large_and_rounding():
    assert d.percent(Decimal("-1.125")) == "-1.13"
    assert d.percent(Decimal("1.125")) == "1.13"
    rows = [dict(value="999999999999999999", kind="A", skip="")] * 12
    assert d.totals(rows, True)["net"] == "11999999999999999988"


def test_cache_and_zero():
    def edit(s):
        s["D34"] = 25
        s["D44"] = 25
        s["D52"] = 0
        s["E34"] = 50
        s["E46"] = 0
        s["E54"] = "=E53/D52"

    b = imports.inspect(sample(edit))
    from .test_tracker import options

    r = imports.plan(
        vault.database(), b, dict(options(b), selected={"2023-01": "final"})
    )
    assert r["2023-02"]["total"]["delta"] == "50"
    assert r["2023-02"]["total"]["rate"] is None
    assert r["2023-02"]["diff"]["rate"] is None and not r["2023-02"]["ready"]


def test_no_alias_merge():
    from .test_tracker import options

    def duplicate(sheet):
        sheet["B35"] = "Dompet"
        sheet["D35"] = 1

    book = imports.inspect(sample(duplicate))
    args = options(book)
    args["mapping"]["2023-B35"] = "2023-B34"
    r = imports.plan(vault.database(), book, dict(args, selected={}))
    assert r["2023-01"]["issues"] and not r["2023-01"]["ready"]


def test_external_change_and_retry(tmp_path):
    store, _ = open_store(tmp_path / "guard")
    arg = dict(rev=store.rev, m="2022-02", op=d.uid(), note="Synthetic")
    saved = store.run("save", arg, store.token)
    assert store.run("save", arg, store.token)["rev"] == saved["rev"]
    store.file.write_bytes(b"invalid")
    with pytest.raises(d.Problem):
        invoke(store, "save", m="2022-02", note="Replacement")
    assert store.file.read_bytes() == b"invalid"
    assert store.rev == saved["rev"]
