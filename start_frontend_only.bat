@echo off
chcp 65001 >nul 2>&1
set "SAFE_RM_AUTO_ADD_TEMP="
set "SAFE_RM_ALLOWED_PATH="
set "SAFE_RM_DENIED_PATH="
set "SAFE_RM_PROTECTION_FLAG="
cd /d "c:\Code\ProblemFeedback\client"
npx vite --host