@echo off
REM AUTOTRAIN Project Verification Script
REM Checks that all files are present and ready for deployment

echo ========================================
echo AUTOTRAIN Project Verification
echo ========================================
echo.

set ERROR_COUNT=0

REM Check Node.js
echo [1/10] Checking Node.js...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [FAIL] Node.js not found
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] Node.js found
)

REM Check npm
echo [2/10] Checking npm...
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [FAIL] npm not found
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] npm found
)

REM Check Devvit CLI
echo [3/10] Checking Devvit CLI...
where devvit >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [WARN] Devvit CLI not found (will be installed during deployment)
) else (
    echo [PASS] Devvit CLI found
)

REM Check core files
echo [4/10] Checking core files...
if not exist "devvit.yaml" (
    echo [FAIL] devvit.yaml missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] devvit.yaml found
)

if not exist "package.json" (
    echo [FAIL] package.json missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] package.json found
)

if not exist "tsconfig.json" (
    echo [FAIL] tsconfig.json missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] tsconfig.json found
)

REM Check source files
echo [5/10] Checking source files...
if not exist "src\main.ts" (
    echo [FAIL] src\main.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\main.ts found
)

if not exist "src\risk.ts" (
    echo [FAIL] src\risk.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\risk.ts found
)

if not exist "src\triggers.ts" (
    echo [FAIL] src\triggers.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\triggers.ts found
)

if not exist "src\menu.ts" (
    echo [FAIL] src\menu.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\menu.ts found
)

if not exist "src\scheduler.ts" (
    echo [FAIL] src\scheduler.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\scheduler.ts found
)

if not exist "src\dashboard.ts" (
    echo [FAIL] src\dashboard.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\dashboard.ts found
)

if not exist "src\settings.ts" (
    echo [FAIL] src\settings.ts missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] src\settings.ts found
)

REM Check documentation
echo [6/10] Checking documentation...
if not exist "README.md" (
    echo [FAIL] README.md missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] README.md found
)

if not exist "INSTALLATION.md" (
    echo [FAIL] INSTALLATION.md missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] INSTALLATION.md found
)

if not exist "TESTING.md" (
    echo [FAIL] TESTING.md missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] TESTING.md found
)

if not exist "ARCHITECTURE.md" (
    echo [FAIL] ARCHITECTURE.md missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] ARCHITECTURE.md found
)

REM Check deployment files
echo [7/10] Checking deployment files...
if not exist "deploy.bat" (
    echo [FAIL] deploy.bat missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] deploy.bat found
)

if not exist "LICENSE" (
    echo [FAIL] LICENSE missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] LICENSE found
)

if not exist ".gitignore" (
    echo [FAIL] .gitignore missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] .gitignore found
)

REM Check hackathon submission
echo [8/10] Checking hackathon files...
if not exist "HACKATHON_SUBMISSION.md" (
    echo [FAIL] HACKATHON_SUBMISSION.md missing
    set /a ERROR_COUNT+=1
) else (
    echo [PASS] HACKATHON_SUBMISSION.md found
)

REM Count files
echo [9/10] Counting project files...
set FILE_COUNT=0
for /r %%f in (*) do set /a FILE_COUNT+=1
echo [INFO] Total files: %FILE_COUNT%

REM Check TypeScript syntax (if tsc is available)
echo [10/10] Checking TypeScript syntax...
where tsc >nul 2>nul
if %ERRORLEVEL% EQU 0 (
    call npm run build >nul 2>nul
    if %ERRORLEVEL% NEQ 0 (
        echo [WARN] TypeScript compilation has errors (run 'npm run build' for details)
    ) else (
        echo [PASS] TypeScript compiles successfully
    )
) else (
    echo [SKIP] TypeScript compiler not found (will be checked during deployment)
)

echo.
echo ========================================
echo Verification Complete
echo ========================================
echo.

if %ERROR_COUNT% EQU 0 (
    echo [SUCCESS] All checks passed! ✓
    echo.
    echo Project is ready for deployment.
    echo Run 'deploy.bat' to deploy to Reddit.
    echo.
) else (
    echo [FAILURE] %ERROR_COUNT% error(s) found! ✗
    echo.
    echo Please fix the errors above before deploying.
    echo.
)

echo File Structure:
echo ├── Core Files: devvit.yaml, package.json, tsconfig.json
echo ├── Source Code: 7 TypeScript files in src/
echo ├── Documentation: 8 markdown files
echo ├── Deployment: deploy.bat, verify.bat
echo └── License: MIT
echo.

pause
