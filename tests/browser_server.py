from pathlib import Path
from tempfile import TemporaryDirectory

from backend.server import serve

from .fixture import sample

if __name__ == "__main__":
    with TemporaryDirectory() as directory:
        root = Path(directory)
        source = root / "simulation.xlsx"
        source.write_bytes(sample())
        serve(root, 18764, source=source)
