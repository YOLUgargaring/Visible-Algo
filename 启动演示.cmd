@echo off
setlocal
cd /d "%~dp0" || exit /b 1
node tools/server.mjs
if errorlevel 1 pause
