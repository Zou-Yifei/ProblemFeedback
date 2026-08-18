@echo off
set "SAFE_RM_AUTO_ADD_TEMP="
set "SAFE_RM_ALLOWED_PATH="
set "SAFE_RM_DENIED_PATH="
set "SAFE_RM_PROTECTION_FLAG="

echo Installing client dependencies...
cd /d "c:\Code\ProblemFeedback\client"
call npm install

if %ERRORLEVEL% neq 0 (
    echo ERROR: npm install failed!
    pause
    exit /b 1
)

echo.
echo Starting frontend dev server...
npx vite

pause