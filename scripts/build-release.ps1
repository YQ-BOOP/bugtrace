param(
  [switch]$SkipZip
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$package = Get-Content -Raw -LiteralPath (Join-Path $root 'package.json') | ConvertFrom-Json
$version = $package.version
$releaseRoot = Join-Path $root 'release'
$site = Join-Path $releaseRoot 'site'
$stage = Join-Path $releaseRoot "BugTrace-PWA-v$version"
$zip = Join-Path $releaseRoot "BugTrace-PWA-v$version.zip"

& node (Join-Path $PSScriptRoot 'build-site.js')
if ($LASTEXITCODE -ne 0) {
  throw 'Static site build failed.'
}

$stageFull = [IO.Path]::GetFullPath($stage)
if (-not $stageFull.StartsWith([IO.Path]::GetFullPath($releaseRoot) + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) {
  throw "Unsafe release target: $stageFull"
}
if (Test-Path -LiteralPath $stage) {
  Remove-Item -LiteralPath $stage -Recurse -Force
}
Copy-Item -LiteralPath $site -Destination $stage -Recurse

if (-not $SkipZip) {
  if (Test-Path -LiteralPath $zip) {
    Remove-Item -LiteralPath $zip -Force
  }
  Compress-Archive -Path (Join-Path $stage '*') -DestinationPath $zip -CompressionLevel Optimal
  $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
  "$hash  $(Split-Path -Leaf $zip)" | Set-Content -LiteralPath (Join-Path $releaseRoot 'SHA256SUMS.txt') -Encoding ASCII
  Write-Host "Built $zip"
  Write-Host "SHA256 $hash"
}

Write-Host "Site staging: $site"
