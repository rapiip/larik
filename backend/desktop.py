"""Run the local service for the lifetime of a dedicated Edge application window."""

import ctypes
import os
import subprocess
from pathlib import Path

from .server import serve
from .update_backup import UpdateError


def launch(port, profile):
    edge = next(
        Path(os.environ[base]) / "Microsoft/Edge/Application/msedge.exe"
        for base in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA")
        if base in os.environ
        and (Path(os.environ[base]) / "Microsoft/Edge/Application/msedge.exe").is_file()
    )
    return subprocess.Popen(
        [
            str(edge),
            f"--app=http://127.0.0.1:{port}/",
            f"--user-data-dir={profile}",
            "--edge-skip-compat-layer-relaunch",
            "--no-first-run",
            "--disable-background-mode",
            "--disable-sync",
            "--inprivate",
            "--disable-extensions",
            "--no-default-browser-check",
        ]
    )


if __name__ == "__main__":
    directory = Path(os.environ["LOCALAPPDATA"]) / "Larik"
    try:
        serve(directory, 18763, desktop=True)
    except UpdateError as exc:
        ctypes.windll.user32.MessageBoxW(
            None,
            f"Larik berhenti karena cadangan sebelum pembaruan gagal. {exc}",
            "Larik",
            48,
        )
    except (SystemExit, Exception):
        ctypes.windll.user32.MessageBoxW(
            None,
            "Periksa apakah Larik sudah berjalan atau Microsoft Edge tidak tersedia.",
            "Larik",
            48,
        )
