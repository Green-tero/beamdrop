import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('beamdropDesktop', {
  platform: process.platform,
  getLanIps: (): string[] => ipcRenderer.sendSync('beamdrop:get-lan-ips') as string[],
  setTheme: (theme: 'light' | 'dark') => {
    if (theme === 'light' || theme === 'dark') {
      ipcRenderer.send('beamdrop:theme', theme);
    }
  }
});
