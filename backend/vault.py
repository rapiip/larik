import os
import sqlite3
from pathlib import Path
from uuid import uuid4

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.argon2 import Argon2id

MAGIC = b"LARIK01"
LIMIT = 24 * 1024 * 1024


def derive(password, salt):
    return Argon2id(
        salt=salt, length=32, iterations=3, lanes=4, memory_cost=65536
    ).derive(password.encode())


def database(raw=None):
    c = sqlite3.connect(":memory:", check_same_thread=False)
    c.row_factory = sqlite3.Row
    if raw is None:
        c.executescript(
            Path(__file__).with_name("schema.sql").read_text(encoding="utf8")
        )
    else:
        c.deserialize(raw)
    c.executescript(
        "PRAGMA trusted_schema=OFF;PRAGMA temp_store=MEMORY;PRAGMA foreign_keys=ON;PRAGMA journal_mode=MEMORY;PRAGMA secure_delete=ON;"
    )
    if (
        c.execute("pragma user_version").fetchone()[0] != 1
        or c.execute("pragma integrity_check").fetchone()[0] != "ok"
        or c.execute("pragma foreign_key_check").fetchone()
    ):
        raise ValueError()
    c.executescript("""
        CREATE TABLE IF NOT EXISTS preferences (k TEXT PRIMARY KEY,v TEXT);
        CREATE TABLE IF NOT EXISTS currencies (pid PRIMARY KEY REFERENCES positions ON DELETE CASCADE);
        CREATE TABLE IF NOT EXISTS fx (vid REFERENCES versions ON DELETE CASCADE,pid TEXT,cents TEXT,rate TEXT,PRIMARY KEY(vid,pid));
        CREATE TABLE IF NOT EXISTS version_details (
            vid PRIMARY KEY REFERENCES versions ON DELETE CASCADE, note TEXT NOT NULL, flow TEXT
        );
        CREATE TABLE IF NOT EXISTS flows (m PRIMARY KEY REFERENCES months ON DELETE CASCADE,amount TEXT);
    """)
    return c


def decrypt(blob, key):
    if not blob.startswith(MAGIC) or len(blob) > LIMIT:
        raise ValueError()
    return AESGCM(key).decrypt(blob[23:35], blob[35:], blob[:23])


def unpack(blob, password):
    salt = blob[7:23]
    key = derive(password, salt)
    return database(decrypt(blob, key)), salt, key


def write(path, c, salt, key):
    raw = c.serialize()
    nonce = os.urandom(12)
    head = MAGIC + salt
    blob = head + nonce + AESGCM(key).encrypt(nonce, raw, head)
    temp = path.with_name(uuid4().hex + ".tmp")
    try:
        with temp.open("xb") as stream:
            stream.write(blob)
            stream.flush()
            os.fsync(stream)
        if decrypt(temp.read_bytes(), key) != raw:
            raise ValueError()
        temp.replace(path)
        return blob
    finally:
        temp.unlink(missing_ok=True)
