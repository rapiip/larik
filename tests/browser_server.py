from pathlib import Path
from tempfile import TemporaryDirectory

from backend import drive_backup
from backend.server import serve

from .fixture import sample

if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        root = Path(directory)
        drive_backup.folder = lambda: root / "simulated-drive"
        source = root / "simulation.xlsx"
        source.write_bytes(sample())
        serve(root, 18764, source=source)
