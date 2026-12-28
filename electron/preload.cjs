const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('formmetDesktop', {
  isDesktop: true,
  platform: process.platform,
  saveProjectFile: (payload) => ipcRenderer.invoke('dialog:saveProjectFile', payload),
  writeProjectFilePath: (payload) => ipcRenderer.invoke('dialog:writeProjectFilePath', payload),
  openProjectFile: () => ipcRenderer.invoke('dialog:openProjectFile'),
  getSyncFolderConfig: () => ipcRenderer.invoke('folderSync:getConfig'),
  pickSyncFolder: () => ipcRenderer.invoke('folderSync:pickFolder'),
  clearSyncFolder: () => ipcRenderer.invoke('folderSync:clearFolder'),
  readSyncFolderFiles: () => ipcRenderer.invoke('folderSync:readAll'),
  writeSyncFolderFiles: (payload) => ipcRenderer.invoke('folderSync:writeAll', payload),
});
