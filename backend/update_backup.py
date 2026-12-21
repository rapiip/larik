"""Pre-update protection. Runs before dependencies or a vault key are available."""

import hashlib
import os
import re
import sys
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

ARCHIVE = re.compile(r"sebelum-update-[0-9]{8}-[0-9]{12}-[0-9a-f]{32}\.vault")
KEEP = 10


class UpdateError(RuntimeError):
    pass


def fingerprint(root):
    digest = hashlib.sha256()
    for folder in ("backend", "dist"):
        for base, dirs, files in os.walk(root / folder, onerror=raise_error):
            dirs.sort()
            for name in sorted(files):
                path = Path(base) / name
                if folder == "backend" and path.suffix not in (".py", ".sql"):
                    continue
                digest.update(path.relative_to(root).as_posix().encode() + b"\0")
                digest.update(hashlib.sha256(path.read_bytes()).digest())
    for name in ("requirements.txt", "package-lock.json"):
        if (root / name).is_file():
            digest.update(hashlib.sha256((root / name).read_bytes()).digest())
    return digest.hexdigest().encode()


def raise_error(error):
    raise error


def publish(path, data):
    tmp = path.with_name(uuid4().hex + ".tmp")
    try:
        with tmp.open("xb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        if tmp.read_bytes() != data:
            raise UpdateError("Verifikasi salinan gagal.")
        tmp.replace(path)
    finally:
        tmp.unlink(missing_ok=True)


def protect(directory, root=None):
    """Build always checks the current bytes. Startup also tracks release changes."""
    try:
        if directory.is_symlink() or directory.is_junction():
            raise UpdateError("Folder profil tidak boleh berupa tautan.")
        active = directory / "data.vault"
        marker = directory / "versi-aplikasi.sha256"
        try:
            files = list(directory.iterdir())
        except FileNotFoundError:
            if root is None:  # Setup on a PC without a profile yet.
                return None
            raise
        if active not in files:
            if marker in files or any(p.suffix == ".vault" for p in files):
                raise UpdateError("Database aktif hilang. Periksa folder profil.")
            return None
        if active.is_symlink() or not active.is_file():
            raise UpdateError("Berkas data tidak sah.")
        version = fingerprint(root) if root is not None else None
        if version and marker in files and marker.read_bytes() == version:
            return None
        raw = active.read_bytes()
        if not raw.startswith(b"LARIK01") or len(raw) <= 51:
            raise UpdateError("Format database tidak dikenali.")
        archives = sorted(
            (p for p in files if ARCHIVE.fullmatch(p.name) and not p.is_symlink()),
            key=lambda p: (p.stat().st_mtime_ns, p.name),
            reverse=True,
        )
        # Setup, build and first launch can see exactly the same encrypted bytes.
        if archives and archives[0].read_bytes() == raw:
            target = archives.pop(0)
        else:
            stamp = datetime.now(UTC).strftime("%Y%m%d-%H%M%S%f")
            target = directory / f"sebelum-update-{stamp}-{uuid4().hex}.vault"
            publish(target, raw)
        if target.read_bytes() != raw or active.read_bytes() != raw:
            raise UpdateError("Data berubah atau salinan tidak cocok.")
        # Keep the verified copy even if the clock moved backwards.
        for old in archives[KEEP - 1 :]:
            old.unlink()
        if version:
            publish(marker, version)
        return target
    except OSError as exc:
        raise UpdateError("Periksa izin folder dan ruang penyimpanan.") from exc


if __name__ == "__main__":
    profile = Path(os.environ["LOCALAPPDATA"]) / "Larik"
    try:
        if protect(profile):
            print("Cadangan sebelum pembaruan terverifikasi.")
            from .drive_backup import refresh

            result = refresh(profile)
            if result and result.get("pending"):
                print("Salinan Drive tertunda. Cadangan lokal tersedia.")
    except UpdateError as exc:
        sys.exit(f"Pembaruan dihentikan. {exc}")
