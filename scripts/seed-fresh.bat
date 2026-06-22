@echo off
cd /d %~dp0..

echo Preventing sleep...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class PM { [DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f); }'; [PM]::SetThreadExecutionState(0x80000001)"

echo.
echo [1/3] Clearing DB...
node scripts/clear-db.js
if errorlevel 1 ( echo clear-db failed & goto restore )

echo.
echo [2/3] Seeding gadgets (VLM per item, takes a few minutes)...
node scripts/seed-gadgets.js
if errorlevel 1 ( echo seed-gadgets failed & goto restore )

echo.
echo [3/3] Seeding extra items...
node scripts/seed-extra.js

:restore
echo.
echo Restoring sleep settings...
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "Add-Type -TypeDefinition 'using System; using System.Runtime.InteropServices; public class PM2 { [DllImport(\"kernel32.dll\")] public static extern uint SetThreadExecutionState(uint f); }'; [PM2]::SetThreadExecutionState(0x80000000)"

echo Done.
pause
