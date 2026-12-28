const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const fs = require('fs');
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

function registerFileDialogHandlers() {
  ipcMain.handle('dialog:saveProjectFile', async (_event, payload) => {
    const defaultFileName =
      payload && typeof payload.defaultFileName === 'string' && payload.defaultFileName.trim()
        ? payload.defaultFileName.trim()
        : 'FormMet-Model.formmet.json';
    const content = payload && typeof payload.content === 'string' ? payload.content : '';
    const win = mainWindow || BrowserWindow.getFocusedWindow();
    const result = await dialog.showSaveDialog(win, {
      title: 'Save FormMetal Project As',
      defaultPath: path.join(app.getPath('documents'), defaultFileName),
      filters: [
        { name: 'FormMetal Project (*.formmet.json)', extensions: ['formmet.json', 'json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }
    const finalPath = result.filePath.toLowerCase().endsWith('.json')
      ? result.filePath
      : `${result.filePath}.formmet.json`;
    await fs.promises.writeFile(finalPath, content, 'utf8');
    return {
      canceled: false,
      filePath: finalPath,
      fileName: path.basename(finalPath),
    };
  });

  ipcMain.handle('dialog:writeProjectFilePath', async (_event, payload) => {
    if (!payload || typeof payload.filePath !== 'string' || !payload.filePath) {
      return { ok: false, error: 'Invalid file path' };
    }
    await fs.promises.writeFile(payload.filePath, String(payload.content ?? ''), 'utf8');
    return {
      ok: true,
      filePath: payload.filePath,
      fileName: path.basename(payload.filePath),
    };
  });

  ipcMain.handle('dialog:openProjectFile', async () => {
    const win = mainWindow || BrowserWindow.getFocusedWindow();
    const result = await dialog.showOpenDialog(win, {
      title: 'Open FormMetal Project File',
      defaultPath: app.getPath('documents'),
      properties: ['openFile'],
      filters: [
        { name: 'FormMetal Project (*.formmet.json, *.json)', extensions: ['formmet.json', 'json'] },
        { name: 'All Files', extensions: ['*'] },
      ],
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { canceled: true };
    }
    const filePath = result.filePaths[0];
    const content = await fs.promises.readFile(filePath, 'utf8');
    return {
      canceled: false,
      filePath,
      fileName: path.basename(filePath),
      content,
    };
  });

  // -------------------------------------------------------------------------
  // Local OneDrive Folder Sync IPC Handlers (strictly sandboxed to user-chosen folder)
  // -------------------------------------------------------------------------
  const syncConfigPath = path.join(app.getPath('userData'), 'folder-sync-config.json');
  const SAFE_PROJECT_FILE_RE = /^[a-zA-Z0-9_-]{1,96}\.formmet\.json$/;

  const readSavedSyncFolderPath = async () => {
    try {
      const raw = await fs.promises.readFile(syncConfigPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.folderPath === 'string' && parsed.folderPath.trim()) {
        return parsed.folderPath.trim();
      }
      return null;
    } catch {
      return null;
    }
  };

  const writeSavedSyncFolderPath = async (folderPath) => {
    if (!folderPath) {
      try {
        await fs.promises.unlink(syncConfigPath);
      } catch {
        // Ignore if file does not exist
      }
      return;
    }
    await fs.promises.writeFile(
      syncConfigPath,
      JSON.stringify({ folderPath, updatedAt: new Date().toISOString() }, null, 2),
      'utf8'
    );
  };

  const resolveAllowedSyncFilePath = (rootFolder, relativePath) => {
    if (typeof relativePath !== 'string' || !relativePath) return null;
    const normalized = relativePath.replace(/\\/g, '/');
    let targetPath = null;
    if (normalized === 'car-profiles.json' || normalized === 'formmet-sync-manifest.json') {
      targetPath = path.resolve(rootFolder, normalized);
    } else if (normalized.startsWith('projects/')) {
      const base = normalized.slice('projects/'.length);
      if (!SAFE_PROJECT_FILE_RE.test(base)) return null;
      targetPath = path.resolve(rootFolder, 'projects', base);
    } else {
      return null;
    }
    const resolvedRoot = path.resolve(rootFolder);
    if (!targetPath.startsWith(resolvedRoot + path.sep)) return null;
    return targetPath;
  };

  const writeFileSafely = async (targetPath, content) => {
    const dir = path.dirname(targetPath);
    await fs.promises.mkdir(dir, { recursive: true });
    const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`;
    try {
      await fs.promises.writeFile(tmpPath, content, 'utf8');
      await fs.promises.rename(tmpPath, targetPath);
    } catch {
      // Fallback when OneDrive briefly locks rename on an existing synced file
      try {
        await fs.promises.unlink(tmpPath);
      } catch {
        // Ignore cleanup failure
      }
      await fs.promises.writeFile(targetPath, content, 'utf8');
    }
  };

  ipcMain.handle('folderSync:getConfig', async () => {
    const folderPath = await readSavedSyncFolderPath();
    if (!folderPath) {
      return { linked: false };
    }
    try {
      const stat = await fs.promises.stat(folderPath);
      if (!stat.isDirectory()) {
        return { linked: false, missing: true };
      }
      return {
        linked: true,
        folderPath,
        folderName: path.basename(folderPath) || folderPath,
      };
    } catch {
      return { linked: false, missing: true };
    }
  });

  ipcMain.handle('folderSync:pickFolder', async () => {
    const win = mainWindow || BrowserWindow.getFocusedWindow();
    const defaultStart =
      process.env.OneDrive ||
      process.env.OneDriveConsumer ||
      process.env.OneDriveCommercial ||
      app.getPath('documents');
    const result = await dialog.showOpenDialog(win, {
      title: 'Choose OneDrive Sync Folder for FormMet',
      defaultPath: defaultStart,
      properties: ['openDirectory', 'createDirectory'],
    });
    if (result.canceled || !result.filePaths || result.filePaths.length === 0) {
      return { canceled: true };
    }
    const folderPath = path.resolve(result.filePaths[0]);
    await writeSavedSyncFolderPath(folderPath);
    return {
      canceled: false,
      folderPath,
      folderName: path.basename(folderPath) || folderPath,
    };
  });

  ipcMain.handle('folderSync:clearFolder', async () => {
    await writeSavedSyncFolderPath(null);
    return { ok: true };
  });

  ipcMain.handle('folderSync:readAll', async () => {
    const folderPath = await readSavedSyncFolderPath();
    if (!folderPath) {
      return { ok: false, error: 'No OneDrive sync folder configured.' };
    }
    try {
      const stat = await fs.promises.stat(folderPath);
      if (!stat.isDirectory()) {
        return { ok: false, error: 'Configured OneDrive sync folder no longer exists.' };
      }
    } catch {
      return { ok: false, error: 'Configured OneDrive sync folder is unavailable.' };
    }

    let carProfilesRaw = null;
    try {
      carProfilesRaw = await fs.promises.readFile(path.join(folderPath, 'car-profiles.json'), 'utf8');
    } catch {
      carProfilesRaw = null;
    }

    const projectFiles = [];
    const projectsDir = path.join(folderPath, 'projects');
    try {
      const entries = await fs.promises.readdir(projectsDir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile() || !entry.name.toLowerCase().endsWith('.json')) continue;
        const fullPath = path.resolve(projectsDir, entry.name);
        if (!fullPath.startsWith(path.resolve(projectsDir) + path.sep)) continue;
        try {
          const content = await fs.promises.readFile(fullPath, 'utf8');
          projectFiles.push({ fileName: entry.name, content });
        } catch {
          // Skip unreadable file cleanly
        }
      }
    } catch {
      // `projects/` directory may not exist yet on first sync
    }

    return {
      ok: true,
      folderName: path.basename(folderPath) || folderPath,
      carProfilesRaw,
      projectFiles,
    };
  });

  ipcMain.handle('folderSync:writeAll', async (_event, payload) => {
    const folderPath = await readSavedSyncFolderPath();
    if (!folderPath) {
      return { ok: false, error: 'No OneDrive sync folder configured.' };
    }
    const files = payload && Array.isArray(payload.files) ? payload.files : [];
    let writtenCount = 0;
    try {
      for (const entry of files) {
        if (!entry || typeof entry.relativePath !== 'string' || typeof entry.content !== 'string') {
          continue;
        }
        const targetPath = resolveAllowedSyncFilePath(folderPath, entry.relativePath);
        if (!targetPath) continue;
        await writeFileSafely(targetPath, entry.content);
        writtenCount += 1;
      }
      return {
        ok: true,
        writtenCount,
        updatedAt: new Date().toISOString(),
      };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Unable to write sync files to folder.',
      };
    }
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    title: 'FormMetal - Metal Fabrication & Motorsport Suite',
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
  registerFileDialogHandlers();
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
