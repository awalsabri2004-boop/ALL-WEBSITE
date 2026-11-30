@echo off
title MoneyTrack Launcher

set "APPDIR=C:\Users\User\APPSHAH\MY APP MONEY TRACKER\MONEY TRACKING"
set "BACKEND=%APPDIR%\backend"
set "MVN=%LOCALAPPDATA%\Programs\apache-maven-3.10.2\bin\mvn.cmd"

echo ============================================
echo   MoneyTrack - starting
echo ============================================
echo.

powershell -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://localhost:8080/api/health' -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto OPEN_APP

if not exist "%MVN%" (
    echo ERROR: Maven not found at:
    echo   %MVN%
    echo Install Maven 3.10.2 or update the MVN path in this file.
    pause
    exit /b 1
)

echo Starting Java backend...
start "MoneyTrack Backend" /MIN /D "%BACKEND%" cmd /c ""%MVN%" spring-boot:run"

echo Waiting for http://localhost:8080/api/health ...
set /a TRIES=0
:WAIT_LOOP
powershell -NoProfile -Command "try { (Invoke-WebRequest -Uri 'http://localhost:8080/api/health' -UseBasicParsing -TimeoutSec 2).StatusCode -eq 200 } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 goto OPEN_APP
set /a TRIES+=1
if %TRIES% GEQ 120 goto FAILED
ping -n 3 127.0.0.1 >nul
goto WAIT_LOOP

:FAILED
echo ERROR: Backend did not start within 4 minutes.
echo Check the "MoneyTrack Backend" window for details.
pause
exit /b 1

:OPEN_APP
echo Backend is running at http://localhost:8080/api
echo Opening the app in your browser...
set "PAGE=%~1"
if "%PAGE%"=="" (
    start "" "%APPDIR%\login.html"
) else (
    start "" "file:///%APPDIR:\=/%/login.html%PAGE%"
)
echo.
echo ============================================
echo   ON YOUR IPHONE (same WiFi), open this:
echo ============================================
powershell -NoProfile -Command "(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } | Select-Object -First 1).IPAddress | ForEach-Object { '  http://' + $_ + ':8080' }"
echo.
echo Data is stored at:
echo   %BACKEND%\data\moneytrack.mv.db
echo.
echo Close the "MoneyTrack Backend" window to stop the server.
echo.
pause
