@echo off
set "PATH=C:\Program Files\Docker\Docker\resources\bin;C:\Program Files\Git\cmd;C:\Windows\System32;C:\Windows;C:\Program Files\nodejs"
cd /d "c:\Code\ProblemFeedback"
docker compose build
echo BUILD_EXIT_CODE=%ERRORLEVEL%