"""Long history for local, synthetic browser checks only."""

import os
import tempfile
from pathlib import Path

from backend import domain as d
from backend import vault
from backend.server import serve


def build():
    c = vault.database()
    names = [
        "Tabungan utama",
        "Cicilan",
        "Dana darurat untuk kebutuhan keluarga jangka panjang",
        "Rekening belanja",
        "Deposito",
        "Kas",
    ]
    ids = [
        d.position(
            c, dict(alias=n, kind="K" if i == 1 else "A", start="2020-01", rank=i)
        )
        for i, n in enumerate(names)
    ]
    months = [d.current()]
    for _ in range(20):
        months.append(d.prev(months[-1]))
    for i, m in enumerate(reversed(months[2:])):
        if i == 9:
            continue
        values = [
            12000000 + i * 200000,
            2000000 - i * 50000,
            30000000,
            4000000,
            25000000,
            0,
        ]
        if i == 17:
            values[0] += 5000000
        d.snapshot(
            c,
            m,
            dict(
                rows={k: dict(value=str(v)) for k, v in zip(ids, values, strict=True)}
            ),
            True,
        )
    d.save_note(c, months[18], "Catatan pembukaan")
    d.save_note(c, months[1], "Menunggu laporan rekening")
    d.change(
        c,
        "settings",
        dict(theme="light", timeout=30, target="100000000", showFlow="yes"),
    )
    c.commit()
    return c


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as folder:
        p = Path(folder)
        salt = os.urandom(16)
        vault.write(p / "data.vault", build(), salt, vault.derive("contoh-saja", salt))
        serve(p, 18766)
