@echo off
setlocal enabledelayedexpansion
title FormMet — Offline Windows Installer Builder

echo ============================================================
echo   FormMet All-In-One Offline Windows Installer Builder
echo ============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [!] Node.js was not found on this PC.
  where winget >nul 2>nul
  if %errorlevel% equ 0 (
    echo [*] Attempting to install Node.js LTS via winget...
    winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
    if %errorlevel% neq 0 (
      echo [ERROR] Could not install Node.js automatically. Please install Node.js 20+ from https://nodejs.org/ and re-run this script.
      pause
      exit /b 1
    )
    echo [*] Node.js installed. Please close and double-click this script again so PATH refreshes.
    pause
    exit /b 0
  ) else (
    echo [ERROR] Please install Node.js 20+ from https://nodejs.org/ and re-run this script.
    pause
    exit /b 1
  )
)

echo [1/3] Installing build dependencies...
call npm install
call npm install --save-dev electron@^45.3.2 electron-builder@^26.18.0
if %errorlevel% neq 0 (
  echo [ERROR] npm install failed. Check your internet connection for this build step and try again.
  pause
  exit /b 1
)

echo.
echo [2/3] Compiling FormMet and packaging all-in-one Windows installer...
call npm run dist:win
if %errorlevel% neq 0 (
  echo [ERROR] Packaging failed. See the log above for details.
  pause
  exit /b 1
)

echo.
echo [3/3] Build complete! Opening release folder...
echo   - release\FormMet-Setup-1.0.0-x64.exe    (All-in-one Windows Installer)
echo   - release\FormMet-Portable-1.0.0-x64.exe (Standalone Portable EXE)
echo.
if exist "%~dp0release" (
  start "" explorer "%~dp0release"
)
pause
