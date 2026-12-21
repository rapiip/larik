$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (!(Test-Path .venv/Scripts/python.exe)) {
        python -m venv .venv
        if ($LASTEXITCODE) {throw 'Gagal membuat lingkungan Python.'}
    }
    .venv/Scripts/python.exe -m backend.update_backup
    if ($LASTEXITCODE) {throw 'Pemasangan dihentikan karena cadangan gagal.'}
    .venv/Scripts/python.exe -m pip install -r requirements.txt
    if ($LASTEXITCODE) {throw 'Instalasi Python gagal.'}
    npm.cmd ci
    if ($LASTEXITCODE) {throw 'Instalasi npm gagal.'}
    npm.cmd run build
    if ($LASTEXITCODE) {throw 'Build gagal.'}
} finally {Pop-Location}
