@echo off
cd /d c:\Code\ProblemFeedback
echo === Step 1: Generating Prisma Client ===
call npx prisma generate --schema=server/prisma/schema.prisma
echo.
echo === Step 2: Creating Database ===
call npx prisma db push --schema=server/prisma/schema.prisma
echo.
echo === Step 3: Creating uploads directory ===
if not exist server\uploads mkdir server\uploads
echo.
echo ==============================
echo   Setup complete!
echo   Now run: npm run dev
echo ==============================
pause