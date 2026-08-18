$env:SAFE_RM_AUTO_ADD_TEMP = ''
$env:SAFE_RM_ALLOWED_PATH = ''
$env:SAFE_RM_DENIED_PATH = ''
$env:SAFE_RM_PROTECTION_FLAG = ''

Write-Host "=== Step 1: Checking MariaDB/MySQL ==="
$mysqlProc = Get-Process -Name 'mysqld' -ErrorAction SilentlyContinue
if ($mysqlProc) {
    Write-Host "mysqld is already running (PID: $($mysqlProc.Id))"
} else {
    Write-Host "mysqld not running, trying to start MariaDB service..."
    $svc = Get-Service -Name 'MySQL' -ErrorAction SilentlyContinue
    if ($svc) {
        if ($svc.Status -ne 'Running') {
            Start-Service -Name 'MySQL'
            Start-Sleep -Seconds 3
        }
        Write-Host "MySQL service started."
    } else {
        $svc2 = Get-Service -Name 'MariaDB' -ErrorAction SilentlyContinue
        if ($svc2) {
            if ($svc2.Status -ne 'Running') {
                Start-Service -Name 'MariaDB'
                Start-Sleep -Seconds 3
            }
            Write-Host "MariaDB service started."
        } else {
            Write-Host "No MySQL/MariaDB service found. Trying standalone..."
            $mysqldPath = 'C:\Program Files\MariaDB 12.3\bin\mysqld.exe'
            if (Test-Path $mysqldPath) {
                Start-Process -FilePath $mysqldPath -ArgumentList '--console' -WindowStyle Hidden
                Start-Sleep -Seconds 5
                Write-Host "mysqld standalone started."
            } else {
                Write-Host "ERROR: Cannot find mysqld. Please start MariaDB/MySQL manually."
                exit 1
            }
        }
    }
}

Write-Host ""
Write-Host "=== Step 2: Generating Prisma Client ==="
Set-Location "c:\Code\ProblemFeedback\server"
npx prisma generate 2>&1 | Write-Host

Write-Host ""
Write-Host "=== Step 3: Pushing Database Schema ==="
npx prisma db push 2>&1 | Write-Host

Write-Host ""
Write-Host "=== Step 4: Starting Backend Server ==="
Set-Location "c:\Code\ProblemFeedback\server"
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd c:\Code\ProblemFeedback\server; npx tsx src\index.ts" -WindowStyle Normal
Write-Host "Backend starting in new window (port 3001)..."

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "=== Step 5: Starting Frontend Dev Server ==="
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd c:\Code\ProblemFeedback\client; npx vite" -WindowStyle Normal
Write-Host "Frontend starting in new window (port 5173)..."

Write-Host ""
Write-Host "=== Done! ==="
Write-Host "Backend:  http://localhost:3001"
Write-Host "Frontend: http://localhost:5173"
Write-Host "Please wait a few seconds for services to fully start."
Write-Host ""
Write-Host "Default accounts:"
Write-Host "  admin / admin123  (admin role)"
Write-Host "  leader1-3 / 123456  (leader role)"
Write-Host "  user1-3 / 123456  (employee role)"