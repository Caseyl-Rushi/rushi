@echo off
title Rushi Backup
echo ==========================================
echo   Rushi backup  -  choose target
echo ==========================================
echo   [1] S: drive (internal storage) - default
echo   [2] USB drive (auto-detect: any USB-bus disk, incl. portable SSD)
echo.
set CHOICE=1
set /p CHOICE=Type 1 or 2 and press Enter:
if "%CHOICE%"=="2" goto usb
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\backup.ps1"
goto done
:usb
set USB=
rem detect by USB bus (covers both removable sticks and portable SSDs that report as fixed disks)
for /f "usebackq delims=" %%d in (`powershell -NoProfile -Command "$d=Get-Disk|Where-Object BusType -eq 'USB'|Where-Object OperationalStatus -eq 'Online'|Select-Object -First 1;if($d){$p=Get-Partition -DiskNumber $d.Number|Where-Object DriveLetter|Select-Object -First 1;if($p){$p.DriveLetter+':'}else{'USB-NO-LETTER'}}"`) do set USB=%%d
if "%USB%"=="" (
  echo No USB drive detected. Plug in the drive and run again.
  pause
  exit /b 1
)
if "%USB%"=="USB-NO-LETTER" (
  echo USB drive found but Windows gave it no drive letter.
  echo Open Disk Management, assign a drive letter, then run again.
  pause
  exit /b 1
)
echo USB target: %USB%\RushiAI-backup
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\backup.ps1" -Target "%USB%\RushiAI-backup"
:done
echo.
echo Done. You can close this window.
pause
