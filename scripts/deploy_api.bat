@echo off
REM ============================================================
REM  Deploy PHP API to XAMPP htdocs
REM  Run after any API change: scripts\deploy_api.bat
REM ============================================================

setlocal

set "PROJECT_NAME=al-israa-react"
set "SCRIPT_DIR=%~dp0"
set "SRC=%SCRIPT_DIR%..\API"
set "DEST=C:\xampp\htdocs\%PROJECT_NAME%\API"

if not exist "%SRC%" (
  echo [ERROR] Source folder not found: %SRC%
  exit /b 1
)

if not exist "C:\xampp\htdocs" (
  echo [ERROR] XAMPP htdocs not found: C:\xampp\htdocs
  echo Make sure XAMPP is installed.
  exit /b 1
)

if not exist "C:\xampp\htdocs\%PROJECT_NAME%" (
  mkdir "C:\xampp\htdocs\%PROJECT_NAME%"
)

if not exist "%DEST%" (
  mkdir "%DEST%"
)

echo Deploying API...
echo   From: %SRC%
echo   To:   %DEST%
echo.

robocopy "%SRC%" "%DEST%" /E /XO /R:2 /W:1 /NFL /NDL /NJH /NJS /XD .git node_modules
set "RC=%ERRORLEVEL%"

REM robocopy exit codes 0-7 are success
if %RC% GEQ 8 (
  echo [ERROR] robocopy failed with code %RC%
  exit /b %RC%
)

echo.
echo [OK] API deployed to %DEST%
echo Test page: http://localhost/%PROJECT_NAME%/API/test.php
echo.

endlocal
exit /b 0
