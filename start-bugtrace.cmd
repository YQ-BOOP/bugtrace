@echo off
cd /d "%~dp0"
start "" /min cmd /c "node server.js"
timeout /t 1 /nobreak >nul
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --app=http://127.0.0.1:47823/
) else (
  start "" "http://127.0.0.1:47823/"
)
