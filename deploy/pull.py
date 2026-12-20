"""Copy an encrypted, atomically replaced vault via SSH without a shell pipeline."""

import argparse
import re
import subprocess
from datetime import datetime
from pathlib import Path
from uuid import uuid4


def save(raw, directory):
    if not raw.startswith(b"LARIK01") or not 51 < len(raw) <= 24 * 1024**2:
        raise ValueError("Format vault tidak sesuai")
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    file = directory / (
        datetime.now().strftime("larik-%Y%m%d-%H%M%S-") + uuid4().hex[:8] + ".vault"
    )
    with file.open("xb") as stream:
        stream.write(raw)
    if file.read_bytes() != raw:
        raise OSError("Salinan tidak cocok")
    return file


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("server")
    parser.add_argument("--key", type=Path, default=Path.home() / ".ssh/larik_oci")
    parser.add_argument(
        "--destination", type=Path, default=Path.home() / "Larik-Backup"
    )
    args = parser.parse_args()
    if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.-]*", args.server):
        parser.error("Gunakan hostname atau IPv4 VM")
    if args.destination.resolve().is_relative_to(Path(__file__).resolve().parents[1]):
        parser.error("Pilih tujuan di luar proyek")
    blob = subprocess.check_output(
        [
            "ssh",
            "-T",
            "-o",
            "IdentitiesOnly=yes",
            "-i",
            str(args.key),
            "ubuntu@" + args.server,
            "sudo -n cat /var/lib/larik/data.vault",
        ]
    )
    print(save(blob, args.destination))
