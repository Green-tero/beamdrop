import { spawn, type ChildProcess } from 'node:child_process';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { app, BrowserWindow, Menu, Tray, clipboard, dialog, ipcMain, nativeImage, shell } from 'electron';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let serverProcess: ChildProcess | null = null;
let isQuitting = false;

const VIRTUAL_IFACE_RE = /vethernet|wsl|docker|hyper-v|vmware|virtualbox|vbox|tailscale|zerotier|tun|tap|wg|nordlynx|proton|wireguard/i;

function getFirstLanIp(): string | null {
  const interfaces = os.networkInterfaces();
  const candidates: { name: string; address: string; score: number }[] = [];

  for (const [name, entries] of Object.entries(interfaces)) {
    if (!entries || VIRTUAL_IFACE_RE.test(name)) continue;
    for (const info of entries) {
      if (info.family !== 'IPv4' || info.internal) continue;
      let score = 0;
      if (/wi-fi|wlan|wireless/i.test(name)) score += 30;
      else if (/ethernet/i.test(name)) score += 20;
      if (info.address.startsWith('192.168.')) score += 10;
      else if (info.address.startsWith('10.')) score += 5;
      candidates.push({ name, address: info.address, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0]?.address ?? null;
}

function findAvailablePort(preferred: number): Promise<number> {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => {
      const ephemeral = net.createServer();
      ephemeral.listen(0, '127.0.0.1', () => {
        const addr = ephemeral.address();
        const port = typeof addr === 'object' && addr ? addr.port : 3000;
        ephemeral.close(() => resolve(port));
      });
    });
    tester.listen(preferred, '127.0.0.1', () => {
      tester.close(() => resolve(preferred));
    });
  });
}

async function waitForHealth(port: number, timeoutMs = 12_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Embedded signaling server did not become ready on port ${port}`);
}

async function startEmbeddedServer(): Promise<number> {
  const port = await findAvailablePort(3000);
  const serverEntry = app.isPackaged
    ? path.join(process.resourcesPath, 'server.cjs')
    : path.resolve(__dirname, './server.cjs');
  const clientDist = app.isPackaged
    ? path.join(process.resourcesPath, 'client', 'dist')
    : path.resolve(__dirname, '../../client/dist');

  serverProcess = spawn(process.execPath, [serverEntry], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      HOST: '0.0.0.0',
      BEAMDROP_CLIENT_DIST: clientDist
    },
    stdio: 'ignore'
  });

  await waitForHealth(port);
  return port;
}

function resolveIconPath(): string {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'assets', 'logo.png')
    : path.resolve(__dirname, '../../assets/logo.png');
}

function createWindow(targetUrl: string): void {
  const icon = nativeImage.createFromPath(resolveIconPath());

  mainWindow = new BrowserWindow({
    title: 'BeamDrop',
    width: 1240,
    height: 820,
    minWidth: 880,
    minHeight: 620,
    center: true,
    show: true,
    backgroundColor: '#ece5d5',
    icon,
    autoHideMenuBar: true,
    titleBarStyle: process.platform === 'win32' ? 'hidden' : 'default',
    titleBarOverlay:
      process.platform === 'win32'
        ? {
            color: '#ece5d5',
            symbolColor: '#161513',
            height: 40
          }
        : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url).catch(() => {});
    return { action: 'deny' };
  });

  mainWindow.on('close', (event) => {
    if (!isQuitting && tray) {
      event.preventDefault();
      mainWindow?.hide();
    }
  });

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
    mainWindow?.focus();
  });

  mainWindow.loadURL(targetUrl).catch(() => {});
}

ipcMain.on('beamdrop:get-lan-ips', (event) => {
  event.returnValue = getFirstLanIp() ? [getFirstLanIp()!] : [];
});

ipcMain.on('beamdrop:theme', (_event, theme: unknown) => {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const isDark = theme === 'dark';
  const bg = isDark ? '#121211' : '#ece5d5';
  const symbolColor = isDark ? '#f1ecdf' : '#161513';
  mainWindow.setBackgroundColor(bg);
  if (process.platform === 'win32') {
    mainWindow.setTitleBarOverlay({
      color: bg,
      symbolColor,
      height: 40
    });
  }
});

function createTray(port: number): void {
  try {
    const icon = nativeImage.createFromPath(resolveIconPath()).resize({ width: 32, height: 32 });
    tray = new Tray(icon);
    tray.setToolTip('BeamDrop');

    const lanIp = getFirstLanIp();
    const lanUrl = lanIp ? `http://${lanIp}:${port}` : `http://127.0.0.1:${port}`;

    const menu = Menu.buildFromTemplate([
      {
        label: 'Open BeamDrop',
        click: () => {
          mainWindow?.show();
          mainWindow?.focus();
        }
      },
      {
        label: `Copy LAN URL (${lanUrl})`,
        click: () => {
          clipboard.writeText(lanUrl);
        }
      },
      { type: 'separator' },
      {
        label: 'Quit',
        click: () => {
          isQuitting = true;
          app.quit();
        }
      }
    ]);

    tray.setContextMenu(menu);
    tray.on('double-click', () => {
      mainWindow?.show();
      mainWindow?.focus();
    });
  } catch {
    tray = null;
  }
}

// Expose real LAN IPv4 ICE candidates so mobile browsers on the same Wi-Fi can connect without mDNS
app.commandLine.appendSwitch('disable-features', 'WebRtcHideLocalIpsWithMdns');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  });
}

app.whenReady().then(async () => {
  if (!gotLock) return;
  try {
    const devUrl = process.env.BEAMDROP_DEV_URL?.trim();
    if (devUrl) {
      createWindow(devUrl);
      createTray(5173);
      return;
    }

    const port = await startEmbeddedServer();
    createWindow(`http://127.0.0.1:${port}`);
    createTray(port);
  } catch (err: unknown) {
    dialog.showErrorBox(
      'BeamDrop Startup Error',
      err instanceof Error ? err.message : String(err)
    );
    isQuitting = true;
    app.quit();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  if (serverProcess) {
    serverProcess.kill();
    serverProcess = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) {
    app.quit();
  }
});
