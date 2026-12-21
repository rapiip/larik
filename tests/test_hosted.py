import pytest
from fastapi.testclient import TestClient

from backend import vault
from backend.server import app_for

HOST = "larik.example.ts.net"
OWNER = "owner@example.com"
ORIGIN = "https://" + HOST
HEADERS = {
    "Origin": ORIGIN,
    "X-Larik": "local",
    "Tailscale-User-Login": OWNER,
    "X-Forwarded-Proto": "https",
}


def test_hosted(tmp_path, monkeypatch):
    monkeypatch.setenv("LARIK_HOST", HOST)
    monkeypatch.setenv("LARIK_OWNER", OWNER)
    password = "synthetic test only"
    with TestClient(app_for(tmp_path, 18763, hosted=True), base_url=ORIGIN) as client:
        assert client.get("/").status_code == 403
        client.headers.update(HEADERS)
        for key, value in (
            ("Host", "example.org"),
            ("Origin", "https://example.org"),
            ("Tailscale-User-Login", "other"),
            ("X-Forwarded-Proto", "http"),
        ):
            assert (
                client.post("/api/status", headers={key: value}, json={}).status_code
                == 403
            )
        assert client.post("/api/status", json={}).json() == {"setup": True}
        assert (
            client.post(
                "/api/unlock", json=dict(password="shorter", setup=True)
            ).status_code
            == 400
        )
        r = client.post("/api/unlock", json=dict(password=password, setup=True))
        assert r.status_code == 200
        for flag in ["Secure", "HttpOnly", "SameSite=strict"]:
            assert flag in r.headers["set-cookie"]
        for action in ("enableRecovery", "resetPassword", "folder", "drive"):
            assert client.post("/api/" + action, json={}).status_code == 400
        rev = client.post(
            "/api/save", json=dict(m="2020-01", note="synthetic", rev=r.json()["rev"])
        ).json()["rev"]
        raw = client.post("/api/download", json=dict(rev=rev)).content
        assert raw == (tmp_path / "data.vault").read_bytes()
        c, _, _ = vault.unpack(raw, password)
        c.close()
        client.post("/api/lock", json={})
        assert client.post("/api/download", json=dict(rev=rev)).status_code == 401
    with TestClient(
        app_for(tmp_path, 18763, hosted=True), base_url=ORIGIN, headers=HEADERS
    ) as client:
        r = client.post("/api/unlock", json=dict(password=password, setup=False))
        assert r.json()["data"]["months"]["2020-01"]["note"] == "synthetic"


def test_no_open_default(tmp_path, monkeypatch):
    monkeypatch.setenv("LARIK_HOST", "*")
    monkeypatch.setenv("LARIK_OWNER", "")
    with pytest.raises(ValueError):
        app_for(tmp_path, 18763, hosted=True)
