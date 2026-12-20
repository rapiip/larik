$ErrorActionPreference = 'Stop'
$directory = Join-Path $env:LOCALAPPDATA 'Larik'
if (!(Test-Path -LiteralPath $directory)) {return}
if ((Get-Item -LiteralPath $directory).Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'Direktori tidak sesuai.'}
$signal = Join-Path $directory 'stop.request'
if (!(Test-Path -LiteralPath $signal)) {New-Item -Path $signal -ItemType File | Out-Null}
for ($i=0; $i -lt 30; $i++) {
    if (!(Test-Path -LiteralPath $signal)) {Write-Host 'Larik menerima permintaan berhenti.'; return}
    Start-Sleep -Milliseconds 100
}
Write-Host 'Layanan tidak aktif atau masih sibuk.'
