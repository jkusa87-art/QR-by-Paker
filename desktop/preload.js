const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('paker', {
  capture: () => ipcRenderer.invoke('capture'),
  save: (name, dataUrl) => ipcRenderer.invoke('save', name, dataUrl),
  copyImage: (dataUrl) => ipcRenderer.invoke('copyImage', dataUrl),
});
contextBridge.exposeInMainWorld('pakerFolder', (a) => ipcRenderer.invoke('paker-folder', a));
