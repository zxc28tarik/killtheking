@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 veya daha yeni bir surum gerekli.
  pause
  exit /b 1
)
node tools\sync_canonical_entrypoint.mjs --serve --open
if errorlevel 1 pause
