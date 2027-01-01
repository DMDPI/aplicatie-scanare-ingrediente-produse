'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const call = (channel) => (...args) => ipcRenderer.invoke(channel, ...args);

contextBridge.exposeInMainWorld('api', {
  state: call('state'),
  saveProvider: call('save-provider'),
  listModels: call('list-models'),
  saveTeam: call('save-team'),
  pickFolder: call('pick-folder'),
  start: call('start'),
  approve: call('approve'),
  stop: call('stop'),
  onEvent: (fn) => ipcRenderer.on('event', (_e, data) => fn(data)),
});
