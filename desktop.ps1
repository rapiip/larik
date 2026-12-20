$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$python = Join-Path $root '.venv\Scripts\pythonw.exe'
if (!(Test-Path -LiteralPath $python) -or !(Test-Path -LiteralPath (Join-Path $root 'dist\index.html'))) {throw 'Jalankan setup.ps1 terlebih dahulu.'}
$folder = Join-Path $env:LOCALAPPDATA 'Larik'
if (!(Test-Path -LiteralPath $folder)) {New-Item -ItemType Directory -Path $folder | Out-Null}
if ((Get-Item -LiteralPath $folder).Attributes -band [IO.FileAttributes]::ReparsePoint) {throw 'Folder profil tidak sesuai.'}
$sid = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
icacls.exe $folder /inheritance:r /grant:r ("*" + $sid + ":(OI)(CI)F") | Out-Null
if ($LASTEXITCODE) {throw 'Gagal membatasi izin folder Larik.'}
$link = Join-Path ([Environment]::GetFolderPath("Desktop")) "Larik.lnk"
$shortcut = (New-Object -ComObject WScript.Shell).CreateShortcut($link)
$shortcut.TargetPath = $python
$shortcut.WorkingDirectory = $root
$shortcut.Arguments = '-m backend.desktop'
$shortcut.Description = 'Larik - Aset pribadi'
$shortcut.IconLocation = (Join-Path $root "public\larik.ico") + ',0'
$shortcut.Save()
Write-Output $link
