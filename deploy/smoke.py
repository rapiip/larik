"""Only uses a fresh Docker volume with synthetic data."""

import subprocess
import time
import uuid

name = "larik-test-" + uuid.uuid4().hex
volume = name + "-data"


def docker(*args):
    subprocess.run(["docker", *args], check=True)


def probe(setup):
    code = """
import http.client, json
conn = http.client.HTTPConnection('127.0.0.1', 18763, timeout=5)
headers = {'Host':'larik.test.ts.net','X-Forwarded-Proto':'https',
           'Tailscale-User-Login':'demo@example.com','Origin':'https://larik.test.ts.net',
           'Content-Type':'application/json', 'X-Larik':'local'}
conn.request('GET','/')
assert conn.getresponse().status == 403
conn.close()
conn.request('POST','/api/unlock',json.dumps(dict(password='synthetic only',setup=SETUP)),headers)
r=conn.getresponse()
assert r.status == 200 and 'Secure' in r.getheader('set-cookie'), r.read()
assert json.loads(r.read())['rev']
"""
    for _ in range(30):
        if (
            subprocess.run(
                ["docker", "exec", name, "python", "-m", "backend.health"],
                stderr=subprocess.DEVNULL,
            ).returncode
            == 0
        ):
            break
        time.sleep(1)
    docker("exec", name, "python", "-c", code.replace("SETUP", str(setup)))


if __name__ == "__main__":
    docker("build", "-t", "larik:smoke", ".")
    docker("volume", "create", volume)
    try:
        docker(
            "run",
            "--rm",
            "-u",
            "0",
            "-v",
            volume + ":/data",
            "larik:smoke",
            "chown",
            "10001:10001",
            "/data",
        )
        docker(
            "run",
            "-d",
            "--name",
            name,
            "--read-only",
            "--tmpfs",
            "/tmp",
            "--cap-drop=ALL",
            "-v",
            volume + ":/data",
            "-e",
            "LARIK_HOST=larik.test.ts.net",
            "-e",
            "LARIK_OWNER=demo@example.com",
            "larik:smoke",
        )
        try:
            probe(True)
            docker("restart", name)
            probe(False)
            print("OK: vault persisted across restart")
        finally:
            docker("rm", "-f", name)
    finally:
        docker("volume", "rm", volume)
