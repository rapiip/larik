#!/bin/bash
set -euo pipefail
umask 077
cd /var/lib/larik
if [[ ! -e data.vault ]]; then
    [[ ! -e /var/backups/larik/initialized ]] || { echo 'Vault hilang' >&2; exit 1; }
    exit 0
fi
[[ $(head -c 7 data.vault) == LARIK01 && $(stat -c %s data.vault) -gt 51 ]]
dest=/var/backups/larik
touch "$dest/initialized"
exec 8>"$dest/lock"
flock 8
snapshot() {
    local group=$1 stamp=$2 keep=$3
    local file="$dest/$group-$stamp.vault"
    cp data.vault "$file.tmp"
    mv -f "$file.tmp" "$file"
    local files=("$dest/$group-"*.vault)
    if (( ${#files[@]} > keep )); then
        rm -- "${files[@]:0:${#files[@]}-keep}"
    fi
}
export TZ=Asia/Jakarta
if [[ ${1:-} == deploy ]]; then
    snapshot deploy "$(date +%Y%m%d-%H%M%S)" 5
else
    snapshot day "$(date +%F)" 7
    snapshot week "$(date +%G-%V)" 4
    snapshot month "$(date +%Y-%m)" 12
fi
