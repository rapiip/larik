param([switch]$NoBrowser,[string]$Workbook)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (!(Test-Path dist/index.html) -or !(Test-Path .venv/Scripts/python.exe)) {throw 'Jalankan setup.ps1 dahulu.'}
    $directory = Join-Path $env:LOCALAPPDATA 'Larik'
    if (!(Test-Path -LiteralPath $directory)) {New-Item -Path $directory -ItemType Directory | Out-Null}
    if ((Get-Item -LiteralPath $directory).Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'Direktori Larik tidak boleh berupa tautan.'}
    $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
    icacls.exe $directory /inheritance:r /grant:r ("*" + $sid + ":(OI)(CI)F") | Out-Null
    if ($LASTEXITCODE) {throw 'Gagal membatasi izin folder Larik.'}
    if ($Workbook) {
        $source = Get-Item -LiteralPath $Workbook
        if ($source.Extension -ne '.xlsx' -or $source.PSIsContainer -or $source.FullName.StartsWith('\\')) {throw 'Gunakan berkas XLSX lokal.'}
        $env:LARIK_WORKBOOK = $source.FullName
    }
    $url = 'http://127.0.0.1:18763/'
    Write-Host "Larik $url  |  Ctrl+C untuk berhenti"
    if ($NoBrowser) {.venv/Scripts/python.exe -m backend.server}
    else {.venv/Scripts/python.exe -m backend.server --open}
    if ($LASTEXITCODE) {throw 'Layanan berhenti. Periksa izin folder dan apakah Larik sudah berjalan.'}
} finally {Remove-Item Env:LARIK_WORKBOOK -ErrorAction SilentlyContinue; Pop-Location}
