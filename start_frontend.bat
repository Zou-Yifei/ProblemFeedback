@echo off
set "SAFE_RM_AUTO_ADD_TEMP="
set "SAFE_RM_ALLOWED_PATH="
set "SAFE_RM_DENIED_PATH="
set "SAFE_RM_PROTECTION_FLAG="
cd /d "c:\Code\ProblemFeedback\client"
echo Starting Vite dev server...
npx vite 2>&1