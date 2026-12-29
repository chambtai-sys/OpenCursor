@echo off
setlocal
cd /d "%~dp0"
if exist "runtime\node.exe" (
  "runtime\node.exe" launcher.js
  goto finished
)
where node.exe >nul 2>nul
if not errorlevel 1 (
  node launcher.js
  goto finished
)
set "CODEX_NODE=%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
if exist "%CODEX_NODE%" (
  "%CODEX_NODE%" launcher.js
  goto finished
)
echo OpenCursor requires Node.js 20 or later. Install Node.js and run this file again.
:finished
if errorlevel 1 pause
endlocal
