'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  loadStore: () => ipcRenderer.invoke('store:load'),
  saveStore: (data) => ipcRenderer.invoke('store:save', data),
  send: (payload) => ipcRenderer.invoke('http:send', payload),
  openFile: (opts) => ipcRenderer.invoke('dialog:openFile', opts),
  saveFile: (opts) => ipcRenderer.invoke('dialog:saveFile', opts),
  readFile: (p) => ipcRenderer.invoke('file:read', p),
  openExternal: (url) => ipcRenderer.invoke('app:openExternal', url),
  openPath: (p) => ipcRenderer.invoke('app:openPath', p),
  dataPath: () => ipcRenderer.invoke('app:dataPath'),
  openDataDir: () => ipcRenderer.invoke('app:openDataDir'),

  // 前后置脚本
  runScript: (payload) => ipcRenderer.invoke('script:run', payload),
  downloadResponse: (payload) => ipcRenderer.invoke('http:download', payload),
  redecode: (payload) => ipcRenderer.invoke('http:redecode', payload),
  runCommand: (payload) => ipcRenderer.invoke('cmd:run', payload),
  exportDocx: (payload) => ipcRenderer.invoke('doc:exportDocx', payload),

  // WebSocket
  wsConnect: (opts) => ipcRenderer.invoke('ws:connect', opts),
  wsSend: (opts) => ipcRenderer.invoke('ws:send', opts),
  wsClose: (opts) => ipcRenderer.invoke('ws:close', opts),
  wsPing: (opts) => ipcRenderer.invoke('ws:ping', opts),
  onWsEvent: (cb) => {
    const listener = (_e, msg) => cb(msg);
    ipcRenderer.on('ws:event', listener);
    return () => ipcRenderer.removeListener('ws:event', listener);
  }
});
