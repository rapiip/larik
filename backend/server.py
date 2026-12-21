import asyncio
import base64
import hashlib
import json
import os
import re
import secrets
import tempfile
import threading
import time
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path

import portalocker
import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool

from . import domain as d
from . import drive_backup, extras, imports, update_backup, vault

ROOT = Path(__file__).resolve().parents[1]


class Store:
    def __init__(self, path, source=None, *, hosted=False):
        self.hosted = hosted
        self.source = source
        self.path = path
        self.file = path / "data.vault"
        self.mutex = threading.RLock()
        self.notice = ""
        self.drive = None
        self.retry_at = 0
        self.delay = 0
        self.failures = 0
        self.lock()

    def lock(self):
        if getattr(self, "c", None):
            self.c.close()
        self.c = self.key = self.token = self.book = None
        self.rev = d.uid()
        self.expiry = 0
        self.last_op = None
        self.chosen = None

    def expire(self):
        with self.mutex:
            if time.monotonic() >= self.expiry and self.c:
                self.lock()

    def mirror(self):
        if not self.hosted:
            self.drive = drive_backup.refresh(self.path)
            self.retry_at = time.monotonic() + 30

    def retry_drive(self):
        if (
            self.drive
            and self.drive.get("pending")
            and time.monotonic() >= self.retry_at
        ):
            with self.mutex:
                self.mirror()

    def backup(self):
        backup = self.path / (d.uid() + ".vault")
        vault.write(backup, self.c, self.salt, self.key)
        copy = vault.database(vault.decrypt(backup.read_bytes(), self.key))
        try:
            d.require(d.state(copy) == d.state(self.c))
        finally:
            copy.close()
        return backup.name

    def archive(self):
        self.notice = ""
        try:
            dest = extras.folder(self.path)
            archive = dest / ("larik-" + d.current() + ".vault")
            vault.write(archive, self.c, self.salt, self.key)
            extras.atomic(dest / "larik-terbaru.vault", archive.read_bytes())
        except Exception:
            self.notice = "Data sudah tersimpan. Cadangan otomatis gagal. Periksa folder di Pengaturan."

    def reply(self):
        try:
            dest = extras.folder(self.path)
            files = [
                p
                for p in self.path.glob("*.vault")
                if dest == self.path or not p.name.startswith("larik-")
            ]
            if dest != self.path:
                files += list(dest.glob("larik-*.vault"))
            stamps = {
                p.name: datetime.fromtimestamp(p.stat().st_mtime, UTC).isoformat()
                for p in files
                if p != self.file and p.is_file()
            }
        except (OSError, d.Problem):
            dest = None
            stamps = {
                p.name: datetime.fromtimestamp(p.stat().st_mtime, UTC).isoformat()
                for p in self.path.glob("*.vault")
                if p != self.file and p.is_file() and not p.name.startswith("larik-")
            }
        return dict(
            data=d.state(self.c),
            rev=self.rev,
            backups=sorted(stamps, key=stamps.get, reverse=True),
            stamps=stamps,
            recovery=(self.path / "windows.key").is_file(),
            drive=self.drive,
            notice=self.notice,
            path=str(dest) if dest else "Folder tidak tersedia",
            linked=self.source is not None or self.chosen is not None,
        )

    def run(self, a, b, cookie):
        if self.hosted and a in {"resetPassword", "enableRecovery", "folder", "drive"}:
            raise d.Problem("Fitur ini hanya tersedia di Windows lokal.")
        if a == "rate":
            with self.mutex:
                self.expire()
                if (
                    not self.token
                    or not cookie
                    or not secrets.compare_digest(cookie, self.token)
                ):
                    return JSONResponse({"error": "Sesi berakhir."}, 401)
            return extras.rate(b["m"])
        with self.mutex:
            self.expire()
            valid = bool(
                self.token and cookie and secrets.compare_digest(cookie, self.token)
            )
            if a == "status":
                return self.reply() if valid else dict(setup=not self.file.exists())
            recovery = self.path / "windows.key"
            if a == "resetPassword":
                d.require(
                    recovery.is_file(),
                    "Aktifkan pemulihan Windows di Pengaturan sebelum lupa sandi.",
                )
                d.require(not self.c, "Kunci sesi yang masih aktif dahulu.")
                password = b["password"]
                d.require(isinstance(password, str) and 6 <= len(password) <= 256)
                import ctypes

                d.require(
                    ctypes.windll.user32.MessageBoxW(
                        None,
                        "Atur ulang sandi Larik dengan akun Windows ini? Cadangan lama tetap memerlukan sandi lama.",
                        "Larik",
                        0x40134,
                    )
                    == 6,
                    "Pemulihan dibatalkan.",
                )
                old = extras.protect(recovery.read_bytes(), True)
                blob = self.file.read_bytes()
                d.require(
                    old[:16] == blob[7:23], "Pemulihan tidak sesuai dengan profil ini."
                )
                c = vault.database(vault.decrypt(blob, old[16:]))
                try:
                    d.state(c)
                    salt = os.urandom(16)
                    key = vault.derive(password, salt)
                    extras.atomic(self.path / (d.uid() + ".vault"), blob)
                    vault.write(self.file, c, salt, key)
                    recovery.unlink()
                finally:
                    c.close()
                a = "unlock"
                b["setup"] = False
                self.delay = 0
            if a == "unlock":
                d.require(
                    time.monotonic() >= self.delay,
                    "Tunggu sebentar sebelum mencoba lagi.",
                )
                password = b["password"]
                d.require(
                    isinstance(password, str) and 6 <= len(password) <= 256,
                    "Gunakan 6 sampai 256 karakter.",
                )
                d.require(
                    bool(b["setup"]) == (not self.file.exists()),
                    "Muat ulang untuk memeriksa status kunci.",
                )
                if self.hosted and not self.file.exists():
                    d.require(len(password) >= 12, "Gunakan minimal 12 karakter.")
                if self.file.exists():
                    try:
                        blob = self.file.read_bytes()
                        c, salt, key = vault.unpack(blob, password)
                        d.state(c)
                    except Exception:
                        self.failures += 1
                        self.delay = time.monotonic() + min(
                            30, 2 ** min(self.failures - 1, 5)
                        )
                        raise d.Problem(
                            "Frasa sandi salah atau penyimpanan tidak dapat dibuka."
                        )
                else:
                    salt = os.urandom(16)
                    key = vault.derive(password, salt)
                    c = vault.database()
                    blob = vault.write(self.file, c, salt, key)
                self.lock()
                self.c, self.salt, self.key = c, salt, key
                self.disk = hashlib.sha256(blob).digest()
                self.token = secrets.token_hex(32)
                self.failures = 0
            elif not valid:
                return JSONResponse({"error": "Sesi berakhir."}, 401)
            if a == "lock":
                self.lock()
                return {}
            if a == "ping":
                return {
                    "left": max(0, int(self.expiry - time.monotonic())),
                    "drive": self.drive,
                    "rev": self.rev,
                }
            self.expiry = (
                time.monotonic()
                + 60 * self.c.execute("select timeout from config").fetchone()[0]
            )
            if a == "unlock":
                self.mirror()
                res = JSONResponse(self.reply())
                res.set_cookie(
                    "larik",
                    self.token,
                    secure=self.hosted,
                    httponly=True,
                    samesite="strict",
                    path="/api",
                )
                return res
            if a == "touch":
                return {}
            if a == "discard":
                self.book = None
                return {}
            if a == "save" and b.get("op") and self.last_op == (b, self.rev):
                return self.reply()
            if b.get("rev") != self.rev:
                return JSONResponse(
                    dict(
                        error="Ada versi yang lebih baru. Bandingkan sebelum memuat ulang.",
                        **self.reply(),
                    ),
                    409,
                )
            if a == "enableRecovery":
                if b["enable"]:
                    d.require(
                        secrets.compare_digest(
                            vault.derive(b["password"], self.salt), self.key
                        ),
                        "Sandi salah.",
                    )
                    extras.atomic(recovery, extras.protect(self.salt + self.key))
                else:
                    recovery.unlink(missing_ok=True)
                return self.reply()
            if a == "drive":
                d.require(isinstance(b.get("enable"), bool))
                try:
                    drive_backup.configure(
                        self.path, b["enable"], b.get("parent", "").strip()
                    )
                except (OSError, update_backup.UpdateError):
                    raise d.Problem(
                        "Pilih folder Google Drive yang tersedia dan dapat ditulis."
                    )
                self.mirror()
                self.rev = d.uid()
                return self.reply()
            if a == "folder":
                cfg = self.path / "backup-folder.txt"
                if b["path"]:
                    folder = Path(b["path"])
                    d.require(
                        folder.is_absolute()
                        and not str(folder).startswith(chr(92) * 2)
                        and folder.is_dir()
                        and not folder.is_junction()
                        and not folder.is_symlink(),
                        "Gunakan folder lokal yang sudah ada.",
                    )
                    dest = folder / "Larik-Backup"
                    dest.mkdir(exist_ok=True)
                    d.require(not dest.is_symlink() and not dest.is_junction())
                    extras.atomic(cfg, str(dest).encode())
                else:
                    cfg.unlink(missing_ok=True)
                self.archive()
                return self.reply()
            if a == "excel":
                return Response(
                    extras.workbook(d.state(self.c)),
                    media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            if a == "download" and self.hosted:
                raw = self.file.read_bytes()
                d.require(hashlib.sha256(raw).digest() == self.disk)
                return Response(raw, media_type="application/octet-stream")
            if a == "backup":
                name = self.backup()
                self.mirror()
                return dict(self.reply(), createdBackup=name)
            if a == "link":
                self.chosen = imports.inspect(
                    base64.b64decode(b["file"], validate=True)
                )
                self.book = None
                return self.reply()
            if a == "source":
                if self.chosen is not None:
                    book = self.chosen
                else:
                    d.require(self.source is not None, "Pilih berkas melalui Impor.")
                    with self.source.open("rb") as stream:
                        raw = stream.read(imports.MAX + 1)
                    book = imports.inspect(raw)
                if b.get("stage"):
                    d.require(
                        not b.get("expected") or b["expected"] == book["fingerprint"],
                        "Workbook berubah. Buka ulang Ringkasan.",
                    )
                    book["linked"] = self.chosen is None
                    self.book = book
                    return dict(
                        book=book,
                        seen=bool(
                            self.c.execute(
                                "select 1 from batches where fingerprint=? and undone=0",
                                (book["fingerprint"],),
                            ).fetchone()
                        ),
                    )
                return imports.source_report(book)
            if a == "inspect":
                self.book = None
                self.book = imports.inspect(base64.b64decode(b["file"], validate=True))
                book = self.book
                return dict(
                    book=book,
                    seen=bool(
                        self.c.execute(
                            "select 1 from batches where fingerprint=? and undone=0",
                            (book["fingerprint"],),
                        ).fetchone()
                    ),
                )
            if a in ("verify", "restore"):
                try:
                    if b.get("name"):
                        name = b["name"]
                        d.require(
                            name in self.reply()["backups"] and name == Path(name).name
                        )
                        directory = (
                            extras.folder(self.path)
                            if name.startswith("larik-")
                            else self.path
                        )
                        raw = (directory / name).read_bytes()
                        d.require(
                            hashlib.sha256(raw).hexdigest() == b.get("hash")
                            or a == "verify"
                        )
                    else:
                        raw = base64.b64decode(b["file"], validate=True)
                    c, _, _ = vault.unpack(raw, b["password"])
                    result = d.state(c)
                except Exception:
                    raise d.Problem(
                        "Cadangan rusak, versi tidak sesuai atau sandi salah."
                    )
                if a == "verify":
                    c.close()
                    return dict(data=result, hash=hashlib.sha256(raw).hexdigest())
                self.backup()
            else:
                c = vault.database(self.c.serialize())
            try:
                if a in ("preview", "apply"):
                    if a == "apply" and self.book and self.book.get("linked"):
                        with self.source.open("rb") as stream:
                            d.require(
                                hashlib.sha256(stream.read(imports.MAX + 1)).hexdigest()
                                == self.book["fingerprint"],
                                "Excel berubah. Buka ulang Ringkasan.",
                            )
                    d.require(
                        self.book and self.book["fingerprint"] == b["fingerprint"],
                        "Pilih ulang workbook.",
                    )
                    report = imports.plan(c, self.book, b, a == "apply")
                    if a == "preview":
                        return dict(report=report)
                    self.backup()
                elif a == "rollback":
                    self.backup()
                    imports.rollback(c, b["id"])
                elif a != "restore":
                    if a == "deleteMonth":
                        self.backup()
                    d.change(c, a, b)
                c.commit()
                d.state(c)
                d.require(
                    hashlib.sha256(self.file.read_bytes()).digest() == self.disk,
                    "Berkas aktif berubah di luar Larik. Simpan cadangan dan periksa berkas sebelum melanjutkan.",
                )
                blob = vault.write(self.file, c, self.salt, self.key)
                self.disk = hashlib.sha256(blob).digest()
                self.c, c = c, self.c
            finally:
                c.close()
            if a in (
                "final",
                "revise",
                "recoverVersion",
                "apply",
                "restore",
                "rollback",
                "deleteMonth",
            ):
                self.archive()
            self.mirror()
            self.rev = d.uid()
            if a == "save":
                self.last_op = (b, self.rev)
            self.book = None
            return self.reply()


def app_for(path, port, source=None, *, hosted=False):
    store = Store(path, source, hosted=hosted)

    @asynccontextmanager
    async def lifespan(app):
        async def timer():
            while True:
                await asyncio.sleep(2)
                await run_in_threadpool(store.expire)
                await run_in_threadpool(store.retry_drive)

        if not hosted and store.file.is_file():
            await run_in_threadpool(store.mirror)
        task = asyncio.create_task(timer())
        yield
        task.cancel()
        store.lock()

    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)
    app.state.store = store
    host = f"127.0.0.1:{port}"

    if hosted:
        host = os.environ["LARIK_HOST"]
        owner = os.environ["LARIK_OWNER"]
        if not re.fullmatch(
            r"[a-z0-9-]+[.][a-z0-9-]+[.]ts[.]net", host
        ) or not re.fullmatch(r"[!-~]+", owner):
            raise ValueError("Konfigurasi Tailscale tidak valid")
    origin = ("https://" if hosted else "http://") + host

    @app.middleware("http")
    async def secure(request, call_next):
        h = request.headers
        if (
            h.getlist("host") != [host]
            or (
                hosted
                and (
                    h.getlist("tailscale-user-login") != [owner]
                    or h.getlist("x-forwarded-proto") != ["https"]
                )
            )
            or len(h.getlist("origin")) > 1
            or h.get("origin", origin) != origin
            or h.get("sec-fetch-site", "none") not in ("same-origin", "none")
        ):
            return JSONResponse({}, 403)
        if request.method == "POST" and (
            h.get("origin") != origin
            or h.get("x-larik") != "local"
            or h.get("content-type") != "application/json"
        ):
            return JSONResponse({}, 403)
        try:
            res = await call_next(request)
        except Exception:
            res = JSONResponse(dict(error="Layanan bermasalah. Coba lagi."), 500)
        if hosted:
            res.headers["Strict-Transport-Security"] = "max-age=31536000"
        res.headers.update(
            {
                "Cache-Control": "no-store",
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
                "Referrer-Policy": "no-referrer",
                "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; connect-src 'self'",
            }
        )
        return res

    @app.post("/api/{action}")
    async def api(action: str, request: Request):
        try:
            raw = bytearray()
            limit = 34 * 1024**2 if action in ("verify", "restore") else 8 * 1024**2
            async for part in request.stream():
                d.require(len(raw) + len(part) <= limit, "Berkas terlalu besar.")
                raw.extend(part)
            return await run_in_threadpool(
                store.run, action, json.loads(raw), request.cookies.get("larik")
            )
        except d.Problem as e:
            return JSONResponse(dict(error=str(e)), 400)
        except OSError:
            return JSONResponse(
                dict(error="Gagal mengakses penyimpanan. Periksa izin dan ruang disk."),
                503,
            )
        except Exception:
            return JSONResponse(
                dict(error="Operasi gagal. Periksa data dan coba lagi."), 400
            )

    app.mount("/", StaticFiles(directory=ROOT / "dist", html=True))
    return app


def serve(path, port, launch=False, source=None, desktop=False, *, hosted=False):
    import webbrowser

    signal = path / "stop.request"

    class LocalServer(uvicorn.Server):
        window = None

        async def on_tick(self, counter):
            if self.window is not None and self.window.poll() is not None:
                return True
            if counter % 10 == 0 and signal.is_file():
                signal.unlink(missing_ok=True)
                return True
            return await super().on_tick(counter)

        async def startup(self, sockets=None):
            await super().startup(sockets)
            if desktop and self.started:
                from .desktop import launch as start_window

                self.window = start_window(port, path / "DesktopWindow")
            if launch and self.started:
                webbrowser.open(f"http://127.0.0.1:{port}/")

    path.mkdir(parents=True, exist_ok=True)
    with portalocker.Lock(str(path / "service.lock"), timeout=0):
        update_backup.protect(path, ROOT)
        signal.unlink(missing_ok=True)
        LocalServer(
            uvicorn.Config(
                app_for(
                    path,
                    port,
                    source,
                    hosted=hosted,
                ),
                host="127.0.0.1",
                port=port,
                proxy_headers=False,
                access_log=False,
                log_config=None,
                log_level="critical",
            )
        ).run()


if __name__ == "__main__":
    import sys

    if sys.argv[1:] == ["--hosted"]:
        os.umask(0o077)
        directory = Path("/data")
        if (
            not any(
                line.split()[4] == "/data"
                for line in Path("/proc/self/mountinfo").read_text().splitlines()
            )
            or (directory / "backup-folder.txt").exists()
        ):
            raise RuntimeError(
                "Pasang volume privat di /data tanpa konfigurasi Windows"
            )
        serve(directory, 18763, hosted=True)
    elif sys.argv[1:] == ["--test"]:
        with tempfile.TemporaryDirectory() as folder:
            serve(Path(folder), 18764)
    else:
        workbook = os.environ.pop("LARIK_WORKBOOK", None)
        serve(
            Path(os.environ["LOCALAPPDATA"]) / "Larik",
            18763,
            "--open" in sys.argv,
            Path(workbook) if workbook else None,
        )
