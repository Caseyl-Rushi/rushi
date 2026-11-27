@echo off
setlocal enabledelayedexpansion
rem ---- find a real python (skip the Microsoft Store stub) ----
set "PY="
if exist "A:\AutoClaw2\resources\vendor\python\python.exe" set "PY=A:\AutoClaw2\resources\vendor\python\python.exe"
if not defined PY where py >nul 2>nul && set "PY=py"
echo [1/3] publishing docs snapshot (web -> docs/ + build.json)...
if defined PY (
  "!PY!" "%~dp0shamayin\nuwa-2.0\web\tools\publish.py"
  if errorlevel 1 (echo [1/3] FAIL: publish.py errored - docs snapshot NOT updated & set "FAIL=1") else echo [1/3] ok
) else (
  echo [1/3] FAIL: python not found - docs snapshot NOT rebuilt
  set "FAIL=1"
)
echo.
echo [2/3] pushing Gitee (archive)...
git push origin master
if errorlevel 1 (echo [2/3] FAIL: Gitee push failed & set "FAIL=1") else echo [2/3] ok
echo.
echo [3/3] pushing GitHub app branch (Pages publish source, first run may pop a login)...
set /a TRY=0
:gh
set /a TRY+=1
git push github master:app
if errorlevel 1 (
  if !TRY! lss 3 (
    echo [3/3] connection reset - retry !TRY!/2 ...
    timeout /t 4 /nobreak >nul
    goto gh
  )
  echo [3/3] FAIL: GitHub push failed after 3 tries - network to github.com reset
  set "FAIL=1"
) else echo [3/3] ok
echo.
if defined FAIL (echo RESULT: FINISHED WITH ERRORS - find the FAIL lines above) else (echo RESULT: all ok - Gitee=origin/master + GitHub Pages=app/docs)
pause
endlocal
