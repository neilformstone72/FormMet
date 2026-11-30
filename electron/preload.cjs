const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('formmetDesktop', {
  isDesktop: true,
  platform: process.platform,
});
