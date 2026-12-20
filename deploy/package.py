"""Pack only application inputs. Do not send a checkout or a user profile."""

import io
import sys
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FILES = """
Dockerfile .dockerignore compose.yaml requirements.txt pyproject.toml
package.json package-lock.json tsconfig.json vite.config.ts index.html
public/mark.svg public/larik.ico backend/schema.sql backend/*.py
src/*.tsx src/*.ts src/*.css src/horizon.svg tests/*.py deploy/install.sh deploy/snapshot.sh
""".split()


def pack(target):
    with tarfile.open(target, "x:gz") as archive:
        for pattern in FILES:
            files = sorted(ROOT.glob(pattern))
            if not files:
                raise FileNotFoundError(pattern)
            for path in files:
                if path.resolve() != path or not path.is_file():
                    raise ValueError(path)
                raw = path.read_bytes()
                if path.suffix == ".sh":
                    raw = raw.replace(b"\r\n", b"\n")
                info = tarfile.TarInfo(path.relative_to(ROOT).as_posix())
                info.size = len(raw)
                archive.addfile(info, io.BytesIO(raw))


if __name__ == "__main__":
    pack(sys.argv[1])
