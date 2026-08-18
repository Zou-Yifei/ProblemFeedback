$env:SAFE_RM_AUTO_ADD_TEMP = ''
$env:SAFE_RM_ALLOWED_PATH = ''
$env:SAFE_RM_DENIED_PATH = ''
$env:SAFE_RM_PROTECTION_FLAG = ''

Write-Host "=== Checking MariaDB ==="
$svc = Get-Service -Name 'MySQL' -ErrorAction SilentlyContinue
if ($svc) {
    Write-Host "MySQL service status: $($svc.Status)"
    if ($svc.Status -ne 'Running') {
        Write-Host "Starting MySQL..."
        Start-Service -Name 'MySQL'
        Start-Sleep -Seconds 2
        Write-Host "MySQL started."
    }
} else {
    Write-Host "MySQL service not found. Checking for MariaDB process..."
    $proc = Get-Process -Name 'mysqld' -ErrorAction SilentlyContinue
    if ($proc) {
        Write-Host "mysqld process is running (PID: $($proc.Id))"
    } else {
        Write-Host "WARNING: No MySQL/MariaDB service or process found!"
    }
}

Write-Host ""
Write-Host "=== Starting Backend ==="
Set-Location "c:\Code\ProblemFeedback\server"
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd c:\Code\ProblemFeedback\server; npx tsx src\index.ts" -WindowStyle Normal
Write-Host "Backend starting in new window..."

Start-Sleep -Seconds 3

Write-Host ""
Write-Host "=== Starting Frontend ==="
Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd c:\Code\ProblemFeedback\client; npx vite" -WindowStyle Normal
Write-Host "Frontend starting in new window..."

Write-Host ""
Write-Host "=== Done ==="
Write-Host "Backend:  http://localhost:3001"
Write-Host "Frontend: http://localhost:5173"
Write-Host "Please wait a few seconds for services to fully start."