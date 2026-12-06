param(
  [switch]$NoStartMenu,
  [switch]$Local,
  [string]$AppUrl = 'https://yq-boop.github.io/bugtrace/'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$installDir = Join-Path $env:LOCALAPPDATA 'Programs\BugTrace'
$desktopShortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'BugTrace.lnk'
$startMenuDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'
$startMenuShortcut = Join-Path $startMenuDir 'BugTrace.lnk'
$uninstallShortcut = Join-Path $startMenuDir '卸载 BugTrace.lnk'

$edgeCandidates = @(
  (Join-Path ${env:ProgramFiles(x86)} 'Microsoft\Edge\Application\msedge.exe'),
  (Join-Path $env:ProgramFiles 'Microsoft\Edge\Application\msedge.exe')
) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
$edge = $edgeCandidates | Select-Object -First 1
if (-not $edge) {
  throw 'Microsoft Edge is required to run BugTrace.'
}

$installFull = [IO.Path]::GetFullPath($installDir)
$localPrograms = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs'))
if (-not $installFull.StartsWith($localPrograms + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw "Unsafe install path: $installFull"
}

New-Item -ItemType Directory -Force -Path $installDir,(Join-Path $installDir 'icons'),(Join-Path $installDir 'screenshots') | Out-Null
$files = @(
  'index.html', 'styles.css', 'scanner.js', 'app.js', 'manifest.webmanifest', 'sw.js',
  'favicon.svg', 'privacy.html', 'README.md', 'STORE_LISTING.md', 'server.js',
  'launch.vbs', 'start-bugtrace.cmd', '停止本地服务.cmd'
)
foreach ($file in $files) {
  Copy-Item -LiteralPath (Join-Path $root $file) -Destination (Join-Path $installDir $file) -Force
}
Copy-Item -Path (Join-Path $root 'icons\*') -Destination (Join-Path $installDir 'icons') -Force
Copy-Item -Path (Join-Path $root 'screenshots\*') -Destination (Join-Path $installDir 'screenshots') -Force
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'uninstall.ps1') -Destination (Join-Path $installDir 'uninstall.ps1') -Force

$fileUrl = if ($Local) {
  ([System.Uri](Join-Path $installDir 'index.html')).AbsoluteUri
} else {
  $AppUrl.TrimEnd('/') + '/'
}
$shell = New-Object -ComObject WScript.Shell

$shortcut = $shell.CreateShortcut($desktopShortcut)
$shortcut.TargetPath = $edge
$shortcut.Arguments = '--app="' + $fileUrl + '"'
$shortcut.WorkingDirectory = $installDir
$shortcut.IconLocation = (Join-Path $installDir 'icons\bugtrace.ico') + ',0'
$shortcut.Description = 'BugTrace 本地代码缺陷扫描'
$shortcut.Save()

if (-not $NoStartMenu) {
  New-Item -ItemType Directory -Force -Path $startMenuDir | Out-Null
  $menuShortcut = $shell.CreateShortcut($startMenuShortcut)
  $menuShortcut.TargetPath = $edge
  $menuShortcut.Arguments = '--app="' + $fileUrl + '"'
  $menuShortcut.WorkingDirectory = $installDir
  $menuShortcut.IconLocation = (Join-Path $installDir 'icons\bugtrace.ico') + ',0'
  $menuShortcut.Description = 'BugTrace 本地代码缺陷扫描'
  $menuShortcut.Save()

  $uninstall = $shell.CreateShortcut($uninstallShortcut)
  $uninstall.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
  $uninstall.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + (Join-Path $installDir 'uninstall.ps1') + '"'
  $uninstall.WorkingDirectory = $installDir
  $uninstall.IconLocation = (Join-Path $installDir 'icons\bugtrace.ico') + ',0'
  $uninstall.Description = '卸载 BugTrace'
  $uninstall.Save()
}

Write-Host "BugTrace installed to $installDir"
Write-Host "Desktop shortcut: $desktopShortcut"

