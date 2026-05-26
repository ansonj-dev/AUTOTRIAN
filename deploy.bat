@echo off
REM AUTOTRAIN Deployment Script for Windows
REM This script automates the deployment process

echo ========================================
echo AUTOTRAIN Deployment Script
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed!
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js found: 
node --version
echo.

REM Check if Devvit CLI is installed
where devvit >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Devvit CLI not found. Installing...
    npm install -g devvit
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install Devvit CLI
        pause
        exit /b 1
    )
)

echo [OK] Devvit CLI found:
devvit --version
echo.

REM Install dependencies
echo [STEP 1/5] Installing dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)
echo [OK] Dependencies installed
echo.

REM Build the project
echo [STEP 2/5] Building project...
call npm run build
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Build failed. Please fix TypeScript errors.
    pause
    exit /b 1
)
echo [OK] Build successful
echo.

REM Check login status
echo [STEP 3/5] Checking Devvit login status...
devvit whoami >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARNING] Not logged in to Devvit
    echo Please login when prompted...
    devvit login
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Login failed
        pause
        exit /b 1
    )
)
echo [OK] Logged in to Devvit
echo.

REM Upload to Reddit
echo [STEP 4/5] Uploading to Reddit...
devvit upload
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Upload failed
    pause
    exit /b 1
)
echo [OK] Upload successful
echo.

REM Prompt for installation
echo [STEP 5/5] Installation
echo.
set /p INSTALL="Do you want to install on a subreddit now? (y/n): "
if /i "%INSTALL%"=="y" (
    set /p SUBREDDIT="Enter subreddit name (without r/): "
    echo Installing on r/%SUBREDDIT%...
    devvit install autotrain r/%SUBREDDIT%
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Installation failed
        pause
        exit /b 1
    )
    echo [OK] Installed on r/%SUBREDDIT%
    echo.
    echo You can now configure AUTOTRAIN at:
    echo https://reddit.com/r/%SUBREDDIT%/about/apps
    echo.
    set /p LOGS="Do you want to watch logs? (y/n): "
    if /i "%LOGS%"=="y" (
        echo Starting log viewer... (Press Ctrl+C to stop)
        devvit logs autotrain --subreddit r/%SUBREDDIT%
    )
)

echo.
echo ========================================
echo Deployment Complete!
echo ========================================
echo.
echo Next steps:
echo 1. Configure settings at: https://reddit.com/r/%SUBREDDIT%/about/apps
echo 2. Create dashboard: Subreddit menu -^> Create AUTOTRAIN Dashboard
echo 3. Test features: Issue strikes, add to watchlist, view risk profiles
echo.
pause
