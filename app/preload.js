const { contextBridge, ipcRenderer } = require('electron');

const call = (ch, ...args) => ipcRenderer.invoke(ch, ...args);

contextBridge.exposeInMainWorld('api', {
  load: () => call('load'),
  save: (data) => call('save', data),
  saveImage: (bytes, ext) => call('saveImage', bytes, ext),
  backup: () => call('backup'),
  openFolder: () => call('openFolder'),
  exportTo: (data) => call('export', data),
  importFrom: () => call('import'),
  webTraer: () => call('webTraer'),
  webImagenes: (lista) => call('webImagenes', lista),
});
