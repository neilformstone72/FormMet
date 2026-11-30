# Building the FormMet Offline Windows Desktop App & Installer

FormMet is packaged as a standalone, **100% offline** Electron desktop application for Windows x64 (`FormMet.exe`) with an interactive NSIS Setup Wizard (`FormMet-Setup-1.0.0-x64.exe`) and a single-file portable executable (`FormMet-Portable-1.0.0-x64.exe`). All calculation engines, bundled IBM Plex fonts, DXF/SVG/CSV exporters, and local workspace persistence run completely locally with zero internet access required.

## Build on Windows (One-Click or Terminal)

### Option A: Double-Click Builder
1. Extract the project folder on your Windows 10/11 PC.
2. Double-click **`build-windows-installer.bat`**.
   - Checks for Node.js (can auto-install via `winget` if missing), installs build dependencies once, compiles the offline app + icons, and opens `release\` with your finished all-in-one `.exe` files.

### Option B: PowerShell / Terminal
1. Install Node.js 20+ and dependencies:
   ```powershell
   npm install
   ```
2. Build the standalone Windows app and NSIS installer:
   ```powershell
   npm run dist:win
   ```
3. Output executables in `release\` (every runtime dependency — Chromium, Node, bundled UI, and IBM Plex fonts — is packaged inside):
   - `release\FormMet-Setup-1.0.0-x64.exe` — All-in-one Windows Setup Wizard (no Node.js or internet required on target PCs)
   - `release\FormMet-Portable-1.0.0-x64.exe` — Single-file standalone portable executable
   - `release\win-unpacked\FormMet.exe` — Unpacked desktop application folder

## Cross-Compile from Linux (Debian/Ubuntu)

1. Install NSIS (`makensis`):
   ```bash
   sudo apt-get update && sudo apt-get install -y nsis
   ```
2. Run the cross-build pipeline:
   ```bash
   npm install
   npm run dist:win
   ```
