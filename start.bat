@echo off
chcp 65001 >nul 2>&1
set "SAFE_RM_AUTO_ADD_TEMP="
set "SAFE_RM_ALLOWED_PATH="
set "SAFE_RM_DENIED_PATH="
set "SAFE_RM_PROTECTION_FLAG="

echo ============================================
echo   ProblemFeedback Project Startup
echo ============================================
echo.

echo [1/4] Checking Node.js...
node --version
if %ERRORLEVEL% neq 0 (
    echo ERROR: Node.js not found! Please install Node.js first.
    pause
    exit /b 1
)

echo.
echo [2/4] Starting Backend Server (port 3001)...
cd /d "c:\Code\ProblemFeedback\server"
start "ProblemFeedback-Backend" cmd /k "cd /d c:\Code\ProblemFeedback\server && npx tsx src\index.ts"

timeout /t 5 /nobreak >nul

echo.
echo [3/4] Initializing default users...
curl -s -X POST http://localhost:3001/api/auth/init 2>nul
echo.

echo.
echo [4/4] Starting Frontend Dev Server (port 5173)...
cd /d "c:\Code\ProblemFeedback\client"
start "ProblemFeedback-Frontend" cmd /k "cd /d c:\Code\ProblemFeedback\client && npx vite"

echo.
echo ============================================
echo   Done!
echo ============================================
echo.
echo   Backend:  http://localhost:3001
echo   Frontend: http://localhost:5173
echo.
echo   Default accounts:
echo     admin / admin123  (admin)
echo     leader1-3 / 123456  (leader)
echo     user1-3 / 123456  (employee)
echo.
echo   Close this window when done.
echo ============================================
pause