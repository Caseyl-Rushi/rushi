@echo off
curl.exe -s -o NUL -f http://localhost:8001/box.html
if %errorlevel%==0 ( echo devserver already running ) else ( start "rushidev-keep" /min python "%~dp0shamayin\nuwa-2.0\web\tools\devserve.py" )
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"' ) do set IP=%%a
set IP=%IP: =%
echo.
echo PC:    http://localhost:8001/box.html
echo Phone: http://%IP%:8001/box.html
echo (keeper runs minimized, auto-revives every 10s)
pause