#!/bin/bash
# Dedicated Ubuntu 24.04 VM. Invoked as root from an isolated release directory.
set -euo pipefail
umask 077
exec 9>/run/larik-deploy.lock
flock -n 9
source /etc/os-release
[[ $ID == ubuntu && $VERSION_ID == 24.04 ]] || { echo "Gunakan Ubuntu 24.04"; exit 1; }
[[ $1 =~ ^[a-zA-Z0-9_+@.-]+$ ]]
export LARIK_OWNER="$1"
if ! command -v tailscale >/dev/null || ! docker compose version >/dev/null 2>&1; then
    export DEBIAN_FRONTEND=noninteractive
    curl -fsSL https://pkgs.tailscale.com/stable/ubuntu/noble.noarmor.gpg -o /usr/share/keyrings/tailscale-archive-keyring.gpg
    curl -fsSL https://pkgs.tailscale.com/stable/ubuntu/noble.tailscale-keyring.list -o /etc/apt/sources.list.d/tailscale.list
    chmod 644 /usr/share/keyrings/tailscale-archive-keyring.gpg /etc/apt/sources.list.d/tailscale.list
    umask 022
    apt-get update
    apt-get install -y docker.io docker-compose-v2 tailscale
    umask 077
fi
systemctl enable --now docker tailscaled
if ! tailscale status --json | python3 -c 'import json,sys; sys.exit(json.load(sys.stdin)["BackendState"] != "Running")'; then
    tailscale up --hostname=larik
fi
LARIK_HOST=$(tailscale status --json | python3 -c 'import json,sys; s=json.load(sys.stdin); assert s["BackendState"]=="Running"; print(s["Self"]["DNSName"].rstrip("."))')
export LARIK_HOST
[[ $LARIK_HOST =~ ^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$ ]]
install -d -m 700 /var/backups/larik /etc/larik
install -d -m 700 -o 10001 -g 10001 /var/lib/larik
cfg=/etc/larik
if [[ -f $cfg/.env ]]; then
    grep -Fxq "LARIK_OWNER=$LARIK_OWNER" "$cfg/.env" || { echo "Identitas pemilik berubah, periksa /etc/larik/.env"; exit 1; }
fi
docker build --pull --target checks -t larik:checks .
docker build -t larik:candidate .
install -m 700 deploy/snapshot.sh /usr/local/sbin/larik-snapshot
cat >/etc/systemd/system/larik-backup.service <<'UNIT'
[Service]
Type=oneshot
ExecStart=/usr/local/sbin/larik-snapshot
UNIT
cat >/etc/systemd/system/larik-backup.timer <<'UNIT'
[Timer]
OnCalendar=*-*-* 02:15:00 Asia/Jakarta
Persistent=true
[Install]
WantedBy=timers.target
UNIT
systemctl daemon-reload
systemctl enable --now larik-backup.timer
compose() { docker compose -p larik -f "$cfg/compose.yaml" "$@"; }
previous=false
if docker image inspect larik:current >/dev/null 2>&1 && [[ -f $cfg/compose.yaml ]]; then
    previous=true
    docker tag larik:current larik:previous
    cp "$cfg/compose.yaml" "$cfg/previous.yaml"
    cp "$cfg/.env" "$cfg/previous.env"
fi
/usr/local/sbin/larik-snapshot deploy
install -m 600 compose.yaml "$cfg/compose.yaml"
printf 'LARIK_HOST=%s\nLARIK_OWNER=%s\n' "$LARIK_HOST" "$LARIK_OWNER" >"$cfg/.env"
docker tag larik:candidate larik:current
if ! compose up -d --wait --wait-timeout 100; then
    if $previous; then
        docker tag larik:previous larik:current
        cp "$cfg/previous.yaml" "$cfg/compose.yaml"
        cp "$cfg/previous.env" "$cfg/.env"
        unset LARIK_HOST LARIK_OWNER
        compose up -d --wait
    fi
    exit 1
fi
tailscale serve --bg http://127.0.0.1:18763
tailscale serve status
echo "Buka https://$LARIK_HOST melalui perangkat Tailscale Anda."
