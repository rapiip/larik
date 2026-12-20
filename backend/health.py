import os
from http.client import HTTPConnection

if __name__ == "__main__":
    conn = HTTPConnection("127.0.0.1", 18763, timeout=3)
    conn.request(
        "GET",
        "/",
        headers={
            "Host": os.environ["LARIK_HOST"],
            "X-Forwarded-Proto": "https",
            "Tailscale-User-Login": os.environ["LARIK_OWNER"],
        },
    )
    response = conn.getresponse()
    if response.status != 200 or b"<html" not in response.read():
        raise SystemExit(1)
