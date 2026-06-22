@echo off
cd /d %~dp0
echo Stopping backend (port 3000)...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000') do taskkill /f /pid %%a 2>nul
echo Done.
pause
