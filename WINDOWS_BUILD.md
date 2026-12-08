# Building the FormMet Offline Windows Desktop App & Installer

FormMet can be packaged as a standalone, **100% offline** Electron desktop application for Windows x64 (`FormMet.exe`) with an interactive NSIS Setup Wizard (`FormMet-Setup-1.0.0-x64.exe`) and a single-file portable executable (`FormMet-Portable-1.0.0-x64.exe`). All calculation engines, bundled IBM Plex fonts, DXF/SVG/CSV exporters, and local workspace persistence run completely locally with zero internet access required once built.

## Requirements on Your Windows PC

- **Windows 10 or Windows 11 (64-bit)**
- **Node.js 22 LTS** (or **20.19+** — `build-windows-installer.bat` automatically installs/selects a compatible Electron build)
- Internet access during the one-time `npm install` + Electron packaging step (the resulting `.exe` files run 100% offline afterward)

## Build on Windows (One-Click or Terminal)

### Option A: Double-Click Builder
1. Download **Windows Project Kit (.zip)** from FormMet (`Export Cut Sheet` -> `Windows Project Kit (.zip)`).
2. Extract the entire ZIP folder to a local drive (e.g., `C:\FormMet\`).
3. Double-click **`build-windows-installer.bat`**.
   - Checks Node.js (can auto-install Node LTS via `winget` if missing), installs dependencies & Electron, compiles the offline app + multi-resolution Windows `.ico`, and opens `release\` with your finished `.exe` files.

### Option B: PowerShell / Terminal
```powershell
npm install
npm install --no-save electron@^45.3.2 electron-builder@^26.18.0
npm run dist:win
```
Output executables in `release\`:
- `release\FormMet-Setup-1.0.0-x64.exe` — All-in-one Windows Setup Wizard
- `release\FormMet-Portable-1.0.0-x64.exe` — Single-file standalone portable executable
- `release\win-unpacked\FormMet.exe` — Unpacked desktop application folder

## Troubleshooting

- **Close FormMet before rebuilding**: If `FormMet.exe` is already running, Windows locks `release\win-unpacked\`. Close the app before re-running `build-windows-installer.bat`.
- **Running from a network share or OneDrive**: Extract the ZIP into a standard local folder such as `C:\FormMet\` rather than running directly inside the compressed ZIP preview.
