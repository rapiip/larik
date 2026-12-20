import secrets
from io import BytesIO
from zipfile import ZipFile

import pytest

from backend import domain as d
from backend import imports
from backend.server import Store

from .fixture import sample


def test_source_numeric():
    out = BytesIO()
    with ZipFile(BytesIO(sample())) as src, ZipFile(out, "w") as dst:
        for n in src.namelist():
            raw = src.read(n)
            if n.endswith("sheet1.xml"):
                raw = raw.replace(b"<v>150</v>", b"<v>1.50E+02</v>")
            dst.writestr(n, raw)
    rows = imports.source_report(imports.inspect(out.getvalue()))["months"]
    assert rows["2023-01"]["snapshot"]["net"] == "125"
    assert rows["2023-01"]["snapshot"]["rate"] == "25.00"
    assert rows["2023-01"]["label"] == "Cocok"
    assert rows["2022-01"]["snapshot"] is None
    assert rows["2023-02"]["label"] == "Periksa"


def test_link(tmp_path):
    src = tmp_path / "input.xlsx"
    src.write_bytes(sample())
    store = Store(tmp_path, src)
    with pytest.raises(d.Problem):
        store.run("unlock", dict(password=secrets.token_hex(3)[:5], setup=True), None)
    password = secrets.token_hex(3)
    store.run("unlock", dict(password=password, setup=True), None)
    before = store.file.read_bytes()
    args = dict(rev=store.rev)
    report = store.run("source", args, store.token)
    assert not store.reply()["data"]["months"]
    assert store.file.read_bytes() == before
    stage = dict(args, stage=True, expected=report["fingerprint"])
    store.run("source", stage, store.token)
    src.write_bytes(sample(lambda s: s.__setitem__("J6", 33)))
    with pytest.raises(d.Problem):
        store.run("apply", args, store.token)
    with pytest.raises(d.Problem):
        store.run("source", stage, store.token)
    store.lock()
    assert store.run("source", args, None).status_code == 401
    store.run("unlock", dict(password=password, setup=False), None)
    assert store.reply()["data"]["months"] == {}
