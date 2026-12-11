const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('formmetDesktop', {
  isDesktop: true,
  platform: process.platform,
  saveProjectFile: (payload) => ipcRenderer.invoke('dialog:saveProjectFile', payload),
  writeProjectFilePath: (payload) => ipcRenderer.invoke('dialog:writeProjectFilePath', payload),
  openProjectFile: () => ipcRenderer.invoke('dialog:openProjectFile'),
});
