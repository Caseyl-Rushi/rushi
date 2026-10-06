@echo off
"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --no-first-run --no-default-browser-check --user-data-dir="%TEMP%\ep_pdf_shim" --print-to-pdf-no-header %* >nul 2>&1
ping -n 13 127.0.0.1 >nul
exit /b 0
