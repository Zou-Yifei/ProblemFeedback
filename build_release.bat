@echo off
setlocal
set "PATH=C:\Program Files\Docker\Docker\resources\bin;C:\Program Files\Git\cmd;C:\Windows\System32;C:\Windows;C:\Program Files\nodejs"
cd /d "D:\Code\PF"

echo [1/2] 切换到合并分支 release/audit-and-progress ...
git checkout release/audit-and-progress
if errorlevel 1 goto :fail

echo [2/2] 构建镜像（第一次要拉 node:20 和 nginx:alpine，请耐心等）...
docker compose build client server > "D:\Code\PF\_build_release_log.txt" 2>&1
if errorlevel 1 goto :fail

echo.
echo ==== 构建成功 ====
docker images ^| findstr /i "pf"
echo 完整日志：D:\Code\PF\_build_release_log.txt
goto :end

:fail
echo.
echo ==== 构建失败，错误码 %ERRORLEVEL% ====
echo 请把 D:\Code\PF\_build_release_log.txt 的内容发给 Claude

:end
pause
