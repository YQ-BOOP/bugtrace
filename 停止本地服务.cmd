@echo off
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort 47823 -State Listen -ErrorAction SilentlyContinue; if ($c) { Stop-Process -Id $c.OwningProcess -Force; Write-Host 'BugTrace local server stopped.' } else { Write-Host 'BugTrace local server is not running.' }"
pause
