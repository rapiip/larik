$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    npm.cmd run build
    if ($LASTEXITCODE) {throw 'Build gagal.'}
    npm.cmd run lint
    if ($LASTEXITCODE) {throw 'Lint UI gagal.'}
    .venv/Scripts/ruff.exe check backend tests
    if ($LASTEXITCODE) {throw 'Lint Python gagal.'}
    .venv/Scripts/python.exe -m pytest -q
    if ($LASTEXITCODE) {throw 'Uji backend gagal.'}
    npm.cmd test
    if ($LASTEXITCODE) {throw 'Uji browser gagal.'}
} finally {Pop-Location}
