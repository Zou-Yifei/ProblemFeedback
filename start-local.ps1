# Local preview one-click startup (local-preview branch)
# 本地预览一键启动：数据库 -> 后端 -> 前端
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot

Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ProblemFeedback - Local Preview Startup" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# 1/4 数据库 (postgres, Docker)
Write-Host "[1/4] Database (postgres)..." -ForegroundColor Yellow
$pg = docker ps -a --filter "name=^pf-postgres$" --format "{{.Names}} {{.Status}}" 2>$null
if ($pg -match 'Up ') {
    Write-Host "  postgres already running."
} elseif ($pg -match 'pf-postgres') {
    Write-Host "  Starting existing postgres container..."
    docker start pf-postgres | Out-Null
    Start-Sleep -Seconds 3
} else {
    Write-Host "  Creating and starting postgres container (first run, pulls image)..."
    docker run -d --name pf-postgres -e POSTGRES_USER=pfuser -e POSTGRES_PASSWORD=pfpassword -e POSTGRES_DB=problemfeedback -p 5432:5432 -v pf_pgdata:/var/lib/postgresql/data --restart unless-stopped postgres:16-alpine | Out-Null
    Start-Sleep -Seconds 6
}

# 2/4 同步数据库结构 + 初始化账号
Write-Host "[2/4] Sync database schema + seed..." -ForegroundColor Yellow
Push-Location "$root\server"
npx prisma db push | Out-Null
node seed.js
Pop-Location

# 3/4 后端 (port 3002)
Write-Host "[3/4] Backend (localhost:3002)..." -ForegroundColor Yellow
$backendUp = (Test-NetConnection -ComputerName localhost -Port 3002 -WarningAction SilentlyContinue).TcpTestSucceeded
if ($backendUp) {
    Write-Host "  Backend already running."
} else {
    Write-Host "  Starting backend..."
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "cd /d `"$root\server`" && npx tsx src/index.ts > `"$root\server\local-server.log`" 2>&1" -WindowStyle Hidden
}

# 4/4 前端 (port 5174)
Write-Host "[4/4] Frontend (localhost:5174)..." -ForegroundColor Yellow
$frontendUp = (Test-NetConnection -ComputerName localhost -Port 5174 -WarningAction SilentlyContinue).TcpTestSucceeded
if ($frontendUp) {
    Write-Host "  Frontend already running."
} else {
    Write-Host "  Starting frontend..."
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "cd /d `"$root\client`" && npx vite > `"$root\client\local-vite.log`" 2>&1" -WindowStyle Hidden
}

Start-Sleep -Seconds 5

Write-Host ""
Write-Host "============================================" -ForegroundColor Green
Write-Host "  Done!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:5174/pf/"
Write-Host "  Backend:  http://localhost:3002/api/health"
Write-Host ""
Write-Host "  Admin account: admin / z111a=z111a"
Write-Host "  (LDAP errors in the log are expected offline and can be ignored)"
Write-Host ""
Write-Host "  Logs:"
Write-Host "    server\local-server.log"
Write-Host "    client\local-vite.log"
Write-Host "============================================" -ForegroundColor Green
