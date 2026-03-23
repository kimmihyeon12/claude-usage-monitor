const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('popupApi', {
  onUpdate: (callback) => {
    ipcRenderer.on('popup-update', (_event, data) => callback(data));
  },
  onConfig: (callback) => {
    ipcRenderer.on('popup-config', (_event, cfg) => callback(cfg));
  },
  refresh: () => ipcRenderer.send('popup-refresh'),
});
