@echo off
rem Starts the Siqaiah demo server (needs Node.js 18+ from https://nodejs.org) and opens the store.
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install it from https://nodejs.org, or just double-click index.html instead.
  pause
  exit /b 1
)
start "" http://localhost:8080
node server.js
pause
