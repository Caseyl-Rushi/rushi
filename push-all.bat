@echo off
echo [1/3] publishing docs snapshot (web -> docs/ + build.json)...
python "%~dp0shamayin\nuwa-2.0\web\tools\publish.py"
echo.
echo [2/3] pushing Gitee (archive)...
git push origin master
echo.
echo [3/3] pushing GitHub app branch (Pages publish source, first run may pop a login)...
git push github master:app
echo.
echo Done: Gitee=origin/master  +  GitHub Pages=app/docs (latest)
pause
