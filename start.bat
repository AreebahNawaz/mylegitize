@echo off
title Legitize - Starting...
color 0A

echo.
echo  ==========================================
echo   LEGITIZE - Compliance Tracking Platform
echo  ==========================================
echo.
echo  Starting development server...
echo.

cd /d "%~dp0"
start "" "http://localhost:3000"
npm run dev

pause
