$env:Path = "C:\Program Files\Docker\Docker\resources\bin;C:\Program Files\Git\cmd;C:\Windows\System32;C:\Windows;C:\Program Files\nodejs"
Set-Location "c:\Code\ProblemFeedback"
docker compose build 2>&1 | Out-File -FilePath "c:\Code\ProblemFeedback\_build_log.txt" -Encoding utf8
"EXIT_CODE: $LASTEXITCODE" | Out-File -FilePath "c:\Code\ProblemFeedback\_build_log.txt" -Append -Encoding utf8