const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;

function createApplicationMenu(win) {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Print Active Cut Sheet',
          accelerator: 'CmdOrCtrl+P',
          click: () => {
            win.webContents.print({ printBackground: true });
          },
        },
        { type: 'separator' },
        { role: 'quit', label: 'Exit FormMet' },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About FormMet',
          click: () => {
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'About FormMet',
              message: `FormMet v${app.getVersion()} (Offline Standalone)`,
              detail:
                'Precision Fabrication Engineering Workbench — 100% Offline\nSheet Metal Bending (K-Factor, BA, BD, OSSB, Metal Folder)\nTube Rotary Draw Bending, Springback Calibration & 3D Joint Profiling\nRollcage & Tubular Chassis Assembly Workbook',
            });
          },
        },
      ],
    },
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: 'FormMet — Sheet Bending & Tube Joint Engineering',
    backgroundColor: '#F8FAFC',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  createApplicationMenu(mainWindow);

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (!devUrl) {
    // Enforce zero external network traffic in standalone offline desktop mode
    mainWindow.webContents.session.webRequest.onBeforeRequest((details, callback) => {
      const url = details.url || '';
      const allowedLocal =
        url.startsWith('file://') ||
        url.startsWith('data:') ||
        url.startsWith('blob:') ||
        url.startsWith('devtools://');
      callback({ cancel: !allowedLocal });
    });
  }

  mainWindow.webContents.session.on('will-download', (_event, item) => {
    const defaultPath = path.join(app.getPath('downloads'), item.getFilename());
    item.setSaveDialogOptions({
      title: 'Save Fabrication File',
      defaultPath,
    });
  });

  mainWindow.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });

  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
