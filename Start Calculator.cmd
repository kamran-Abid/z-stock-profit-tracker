@echo off
cd /d "%~dp0"
curl.exe -fsS http://127.0.0.1:4173/api/calculations >nul 2>nul
if not errorlevel 1 (
  start "" "http://127.0.0.1:4173/"
  exit /b
)
call npm.cmd run build
if errorlevel 1 (
  pause
  exit /b 1
)
set PORT=4173
start "" /b node --experimental-sqlite server.js
for /L %%i in (1,1,10) do (
  timeout /t 1 /nobreak >nul
  curl.exe -fsS http://127.0.0.1:4173/api/calculations >nul 2>nul && goto ready
)
echo Could not start the local calculator.
pause
exit /b 1
:ready
start "" "http://127.0.0.1:4173/"
echo Keep this window open while using the calculator. Close it to stop the server.
pause >nul
