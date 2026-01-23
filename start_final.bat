@echo off
REM Snowflake React Project Startup Script
REM This script will always work in its own directory

REM Change to the directory where this script is located
cd /d "%~dp0"
echo Working directory: %cd%

set PORT=3000

echo Starting Snowflake React Project on port %PORT%...

REM Check if package.json exists
if not exist "package.json" (
    echo ERROR: package.json not found
    echo Please ensure you are running this script in the correct React project directory
    pause
    exit /b 1
)

echo Checking dependencies...
REM Check if node_modules exists
if not exist "node_modules" (
    echo Dependencies not found, installing...
    npm install
    if errorlevel 1 (
        echo Dependency installation failed
        pause
        exit /b 1
    )
    echo Dependencies installed successfully
)

echo Checking if port %PORT% is in use...
REM Simple port check without complex syntax
netstat -ano | findstr :%PORT% >nul 2>nul
if errorlevel 1 (
    echo Port %PORT% is available
) else (
    echo Port %PORT% is in use, attempting to release it...
    
    REM Try to kill any process using the port (simple approach)
    taskkill /f /im node.exe >nul 2>nul
    if errorlevel 1 (
        echo Warning: Could not kill node processes automatically
    ) else (
        echo Killed all node processes
    )
    
    REM Try a more general approach
    taskkill /f /fi "pid gt 0" /fi "pid ne %pid%" >nul 2>nul
)

REM Set the port and start the development server
echo Setting PORT=%PORT%
set PORT=%PORT%
echo Starting development server on port %PORT%...
start "Snowflake React Project" npm start

REM Open browser automatically after a short delay
echo Waiting for server to start...
timeout /t 3 /nobreak >nul
echo Opening browser...
start "" http://localhost:%PORT%/

echo Project started on port %PORT%, press any key to exit...
pause >nul
