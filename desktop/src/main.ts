import { spawn, type ChildProcess } from 'node:child_process';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { app, BrowserWindow, Menu, Tray, clipboard, nativeImage, shell } from 'electron';

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let serverProcess: ChildProcess | null = null;
let isQuitting = false;

function getFirstLanIp(): string | null {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return null;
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
    ? path.join(process.resourcesPath, 'server', 'dist', 'index.js')
    : path.resolve(__dirname, '../../server/dist/index.js');

  serverProcess = spawn(process.execPath, [serverEntry], {
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: '1',
      PORT: String(port),
      HOST: '0.0.0.0'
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
    width: 1240,
    height: 820,
    minWidth: 880,
    minHeight: 620,
    backgroundColor: '#0e0e0f',
    icon,
    autoHideMenuBar: true,
    titleBarStyle: process.platform === 'win32' ? 'hidden' : 'default',
    titleBarOverlay:
      process.platform === 'win32'
        ? {
            color: '#141416',
            symbolColor: '#a19e98',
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

  mainWindow.loadURL(targetUrl).catch(() => {});
}

function createTray(port: number): void {
  const icon = nativeImage.createFromPath(resolveIconPath()).resize({ width: 16, height: 16 });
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
}

app.whenReady().then(async () => {
  const devUrl = process.env.BEAMDROP_DEV_URL?.trim();
  if (devUrl) {
    createWindow(devUrl);
    createTray(5173);
    return;
  }

  const port = await startEmbeddedServer();
  createWindow(`http://127.0.0.1:${port}`);
  createTray(port);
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
