Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "c:\Code\ProblemFeedback\client"
WshShell.Environment("Process").Remove "SAFE_RM_AUTO_ADD_TEMP"
WshShell.Environment("Process").Remove "SAFE_RM_ALLOWED_PATH"
WshShell.Environment("Process").Remove "SAFE_RM_DENIED_PATH"
WshShell.Environment("Process").Remove "SAFE_RM_PROTECTION_FLAG"
WshShell.Run "cmd /k ""set SAFE_RM_AUTO_ADD_TEMP= & set SAFE_RM_ALLOWED_PATH= & set SAFE_RM_DENIED_PATH= & set SAFE_RM_PROTECTION_FLAG= & cd /d c:\Code\ProblemFeedback\client & npx vite --host""", 1, False