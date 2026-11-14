@echo off
title Rushi Backup
echo ==========================================
echo   Rushi backup  -  choose target
echo ==========================================
echo   [1] S: drive (internal storage) - default
echo   [2] USB drive (auto-detect first one)
echo.
set CHOICE=1
set /p CHOICE=Type 1 or 2 and press Enter:
if "%CHOICE%"=="2" goto usb
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\backup.ps1"
goto done
:usb
set USB=
for /f "usebackq delims=" %%d in (`powershell -NoProfile -Command "(Get-CimInstance Win32_LogicalDisk | Where-Object DriveType -eq 2 | Select-Object -First 1).DeviceID"`) do set USB=%%d
if "%USB%"=="" (
  echo No USB drive detected. Plug in the drive and run again.
  pause
  exit /b 1
)
echo USB target: %USB%\RushiAI-backup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\backup.ps1" -Target "%USB%\RushiAI-backup"
:done
echo.
echo Done. You can close this window.
pause
