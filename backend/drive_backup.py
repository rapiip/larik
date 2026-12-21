"""Encrypted local history and a separate folder for Drive for desktop.

Only the sync client can report whether an upload has reached Google.
This module also runs during setup, before dependencies are installed.
"""

import hashlib
import re
from datetime import UTC, datetime, timedelta
from pathlib import Path
from uuid import uuid4

from .update_backup import ARCHIVE, KEEP, UpdateError, publish

VERSION = re.compile(r"versi-[0-9]{20}-[0-9a-f]{64}\.vault")
MONTH = re.compile(r"bulan-[0-9]{4}-[0-9]{2}\.vault")
LATEST = "terbaru.vault"
CONFIG = "drive-profile.txt"


def folder():
    return Path.home() / "Larik-Drive"


def settings(path):
    value, _, parent = (path / CONFIG).read_text(encoding="utf8").partition("\n")
    if not re.fullmatch("[0-9a-f]{32}", value):
        raise UpdateError("Profil Drive tidak sah.")
    if parent and (not Path(parent).is_absolute() or parent.startswith(chr(92) * 2)):
        raise UpdateError("Folder Drive tidak sah.")
    return value, Path(parent) if parent else None


def directory(path):
    if path.is_symlink() or path.is_junction():
        raise UpdateError("Folder cadangan tidak boleh berupa tautan.")
    path.mkdir(exist_ok=True)
    return path


def configure(path, enabled, parent=""):
    cfg = path / CONFIG
    if not enabled:
        cfg.unlink(missing_ok=True)
        return
    if not parent and cfg.exists():
        return
    profile = uuid4().hex
    if parent:
        base = Path(parent)
        if (
            not base.is_absolute()
            or str(base).startswith(chr(92) * 2)
            or not base.is_dir()
            or base.is_symlink()
            or base.is_junction()
            or base.is_relative_to(path)
            or base.is_relative_to(Path(__file__).resolve().parents[1])
        ):
            raise OSError("Folder Drive tidak sah.")
        dest = directory(base / "Larik-Drive") / ("Profil-" + profile)
        dest.mkdir()
        profile += "\n" + str(base)
    publish(cfg, profile.encode("utf8"))


def copy_checked(dest, raw):
    if dest.is_symlink() or dest.is_junction():
        raise UpdateError("Tujuan cadangan tidak sah.")
    if not dest.exists() or dest.read_bytes() != raw:
        publish(dest, raw)
        if dest.read_bytes() != raw:
            raise UpdateError("Salinan tidak cocok.")


def versions(path, pattern):
    return sorted(
        (
            p
            for p in path.iterdir()
            if pattern.fullmatch(p.name) and p.is_file() and not p.is_symlink()
        ),
        reverse=True,
    )


def sync(path):
    """Keep local files first. Retry from disk after failures, including restarts."""
    profile, parent = settings(path)
    local = directory(path / "riwayat-lokal")
    active = path / "data.vault"
    if active.is_symlink():
        raise UpdateError("Berkas data tidak sah.")
    raw = active.read_bytes()
    if not raw.startswith(b"LARIK01") or not 51 < len(raw) <= 24 * 1024**2:
        raise UpdateError("Berkas data tidak sah.")
    now = datetime.now(UTC)
    digest = hashlib.sha256(raw).hexdigest()
    history = versions(local, VERSION)
    if not history or not history[0].name.endswith(digest + ".vault"):
        name = f"versi-{now:%Y%m%d%H%M%S%f}-{digest}.vault"
        history.insert(0, local / name)
    copy_checked(history[0], raw)
    copy_checked(local / LATEST, raw)
    month = f"bulan-{now + timedelta(hours=7):%Y-%m}.vault"
    copy_checked(local / month, raw)
    for old in history[KEEP:]:
        old.unlink()

    if parent:
        dest = parent / "Larik-Drive" / ("Profil-" + profile)
        # A different Google account might later use the same drive letter.
        if not dest.is_dir() or any(
            p.is_junction() or p.is_symlink() for p in (parent, dest.parent, dest)
        ):
            raise UpdateError("Folder profil Drive tidak tersedia.")
    else:
        dest = directory(directory(folder()) / ("Profil-" + profile))
    # Limit rotation to this installation. Never prune unrelated files or months.
    wanted = history[:KEEP] + versions(path, ARCHIVE)[:KEEP]
    months = versions(local, MONTH)
    for source in wanted + months:
        target = dest / source.name
        if source == history[0] or source.name == month or not target.exists():
            copy_checked(target, source.read_bytes())
    copy_checked(dest / LATEST, raw)
    for pattern in (VERSION, ARCHIVE):
        for target in versions(dest, pattern)[KEEP:]:
            target.unlink()
    return dict(
        folder=str(dest.parent),
        direct=bool(parent),
        profile=dest.name,
        checked=now.isoformat(),
        local=str(local),
    )


def refresh(path):
    try:
        if not (path / CONFIG).exists():
            return None
        return sync(path)
    except (OSError, ValueError, UpdateError):
        return dict(pending=True)
