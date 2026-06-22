@echo off
cd /d %~dp0
echo Building frontend...
call npm run build
if errorlevel 1 (
  echo Build failed.
  pause
  exit /b 1
)
echo Starting backend...
start "RAG Backend" node src/server.js
echo Open http://localhost:3000
pause
