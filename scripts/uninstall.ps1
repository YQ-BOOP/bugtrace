param(
  [switch]$Force
)

$ErrorActionPreference = 'Stop'
$installDir = Join-Path $env:LOCALAPPDATA 'Programs\BugTrace'
$desktopShortcut = Join-Path ([Environment]::GetFolderPath('Desktop')) 'BugTrace.lnk'
$startMenuDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'
$startMenuShortcut = Join-Path $startMenuDir 'BugTrace.lnk'
$uninstallShortcut = Join-Path $startMenuDir '卸载 BugTrace.lnk'

if (-not $Force) {
  $answer = Read-Host '确定卸载 BugTrace 吗？输入 Y 继续'
  if ($answer -notin @('Y', 'y')) {
    Write-Host '已取消卸载。'
    exit 0
  }
}

foreach ($shortcut in @($desktopShortcut, $startMenuShortcut, $uninstallShortcut)) {
  if (Test-Path -LiteralPath $shortcut) {
    Remove-Item -LiteralPath $shortcut -Force
  }
}

if (Test-Path -LiteralPath $installDir) {
  $installFull = [IO.Path]::GetFullPath($installDir)
  $localPrograms = [IO.Path]::GetFullPath((Join-Path $env:LOCALAPPDATA 'Programs'))
  if (-not $installFull.StartsWith($localPrograms + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Unsafe uninstall path: $installFull"
  }
  Remove-Item -LiteralPath $installDir -Recurse -Force
}

Write-Host 'BugTrace 已卸载。'
