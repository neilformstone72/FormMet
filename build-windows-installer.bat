@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
title FormMet - Offline Windows Installer Builder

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
      echo [ERROR] Could not install Node.js automatically.
      echo         Please install Node.js 22 LTS from https://nodejs.org/ and re-run this script.
      pause
      exit /b 1
    )
    echo [*] Node.js installed. Please close and double-click this script again so PATH refreshes.
    pause
    exit /b 0
  ) else (
    echo [ERROR] Please install Node.js 22 LTS from https://nodejs.org/ and re-run this script.
    pause
    exit /b 1
  )
)

for /f "delims=" %%v in ('node -v') do set NODE_VER=%%v
echo [*] Detected Node.js %NODE_VER%

node -e "const [maj,min]=process.versions.node.split('.').map(Number); if(maj<20||(maj===20&&min<19)) process.exit(1);"
if %errorlevel% neq 0 (
  echo [ERROR] Node.js %NODE_VER% is too old. FormMet requires Node.js 20.19+ ^(Node 22 LTS recommended^).
  echo         Please update Node.js from https://nodejs.org/ and re-run this script.
  pause
  exit /b 1
)

set ELECTRON_PKG=electron@^45.3.2
node -e "const [maj,min]=process.versions.node.split('.').map(Number); if(maj<22||(maj===22&&min<12)) process.exit(1);"
if %errorlevel% neq 0 (
  set ELECTRON_PKG=electron@^39.8.10
  echo [*] Using !ELECTRON_PKG! for compatibility with Node.js %NODE_VER%
)

if exist "package-lock.json" del /f /q "package-lock.json" >nul 2>nul
if exist "bun.lock" del /f /q "bun.lock" >nul 2>nul

echo.
echo [1/3] Installing app dependencies...
call npm install --no-audit --no-fund
if %errorlevel% neq 0 (
  echo.
  echo [ERROR] npm install failed. Check your internet connection and re-run this script.
  pause
  exit /b 1
)

echo.
echo [2/3] Installing Windows packaging tools (!ELECTRON_PKG! + electron-builder)...
set CSC_IDENTITY_AUTO_DISCOVERY=false
set WIN_CSC_LINK=
set CSC_LINK=
call npm install --no-save --no-audit --no-fund !ELECTRON_PKG! electron-builder@^26.18.0
if %errorlevel% neq 0 (
  echo.
  echo [ERROR] Failed to install Electron / electron-builder.
  echo         If a proxy or firewall blocked GitHub Electron downloads, check your connection and retry.
  pause
  exit /b 1
)

echo.
echo [3/3] Compiling FormMet and packaging offline Windows executables...
call npm run dist:win
if %errorlevel% neq 0 (
  echo.
  echo [ERROR] Windows packaging failed. See the error log above for details.
  pause
  exit /b 1
)

echo.
echo ============================================================
echo   Build complete! Files created in release\ :
echo   - release\FormMet-Setup-1.0.0-x64.exe    (Windows Installer)
echo   - release\FormMet-Portable-1.0.0-x64.exe (Standalone Portable)
echo ============================================================
echo.
if exist "%~dp0release" (
  start "" explorer "%~dp0release"
)
pause
