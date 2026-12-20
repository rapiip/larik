[CmdletBinding()]
param(
    [ValidatePattern('^[a-zA-Z0-9][a-zA-Z0-9.-]*$')][string]$Server,
    [ValidatePattern('^[a-zA-Z0-9_+@.-]+$')][string]$Owner,
    [string]$Key = "$HOME\.ssh\larik_oci",
    [switch]$CheckOnly,
    [switch]$CreateKey
)
$ErrorActionPreference = 'Stop'
function Assert-LarikSuccess([string]$Stage) {
    if ($LASTEXITCODE -ne 0) { throw "Gagal pada tahap $Stage ($LASTEXITCODE)" }
}
if ($CreateKey) {
    if ((Test-Path -LiteralPath $Key) -or (Test-Path -LiteralPath "$Key.pub")) {throw 'Kunci sudah ada. Gunakan berkas .pub yang tersedia.'}
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $Key) | Out-Null
    ssh-keygen -t rsa -b 4096 -f $Key -C larik-oci
    Assert-LarikSuccess 'pembuatan kunci'
    Write-Host "Unggah hanya $Key.pub ke Oracle"
    return
}
if (!$CheckOnly -and (!$Server -or !$Owner -or !(Test-Path -LiteralPath $Key -PathType Leaf))) {
    throw 'Berikan -Server, -Owner dan kunci SSH yang sesuai (-Key).'
}
$id = [guid]::NewGuid().ToString('N')
$file = Join-Path ([IO.Path]::GetTempPath()) "larik-$id.tar.gz"
Push-Location $PSScriptRoot
try {
    $python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
    & $python deploy/package.py $file
    Assert-LarikSuccess 'paket deploy'
    if ($CheckOnly) {
        $savedHost = $env:LARIK_HOST
        $savedOwner = $env:LARIK_OWNER
        try {
            $env:LARIK_HOST = 'larik.test.ts.net'
            $env:LARIK_OWNER = 'demo@example.com'
            docker compose config --quiet
            Assert-LarikSuccess 'Compose'
        } finally {
            $env:LARIK_HOST = $savedHost
            $env:LARIK_OWNER = $savedOwner
        }
        & $python -c "import subprocess, sys; subprocess.run(['docker','build','--target','checks','-t','larik:checks','-'],stdin=open(sys.argv[1],'rb'),check=True)" $file
        Assert-LarikSuccess 'uji Linux'
        & $python deploy/smoke.py
        Assert-LarikSuccess 'restart container'
        return
    }
    $remote = "ubuntu@$Server"
    $folder = "larik-release-$id"
    ssh -i $Key -o IdentitiesOnly=yes $remote "mkdir -m 700 $folder"
    Assert-LarikSuccess 'SSH'
    scp -i $Key -o IdentitiesOnly=yes $file "${remote}:$folder/app.tar.gz"
    Assert-LarikSuccess 'pengiriman paket'
    ssh -t -i $Key -o IdentitiesOnly=yes $remote "cd $folder && tar -xzf app.tar.gz && sudo bash deploy/install.sh '$Owner'"
    Assert-LarikSuccess 'instalasi Larik'
} finally {
    Pop-Location
    if (Test-Path -LiteralPath $file) {Remove-Item -LiteralPath $file}
}
