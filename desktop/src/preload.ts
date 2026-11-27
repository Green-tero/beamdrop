import os from 'node:os';
import { contextBridge } from 'electron';

function getLanIps(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        ips.push(info.address);
      }
    }
  }
  return ips;
}

contextBridge.exposeInMainWorld('beamdropDesktop', {
  platform: process.platform,
  getLanIps
});
