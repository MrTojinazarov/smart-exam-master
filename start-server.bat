@echo off
REM SMART EXAM MASTER — Windows uchun localhost server (PWA va oflayn kesh uchun)
cd /d "%~dp0"
set PORT=8080
echo SMART EXAM MASTER: http://localhost:%PORT%   (to'xtatish: Ctrl+C)
start "" http://localhost:%PORT%/
where python >nul 2>nul && (python -m http.server %PORT% --bind 127.0.0.1 & goto :eof)
where node >nul 2>nul && (node tools\serve.js %PORT% & goto :eof)
powershell -NoProfile -ExecutionPolicy Bypass -File tools\serve.ps1 -Port %PORT%
