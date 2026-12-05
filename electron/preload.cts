import { contextBridge } from 'electron';

contextBridge.exposeInMainWorld('localbenchDesktop', {
  platform: process.platform,
});
