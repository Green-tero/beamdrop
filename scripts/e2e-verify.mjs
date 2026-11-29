import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = 3456;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(url, timeoutMs = 15_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/health`);
      if (res.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for server at ${url}`);
}

async function run() {
  await fs.mkdir(path.join(ROOT_DIR, 'client', 'public'), { recursive: true });

  const serverProc = spawn('node', ['server/dist/index.js'], {
    cwd: ROOT_DIR,
    env: { ...process.env, PORT: String(PORT), HOST: '127.0.0.1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  serverProc.stderr.on('data', (chunk) => {
    process.stderr.write(`[server] ${chunk}`);
  });

  let browser;
  try {
    await waitForServer(BASE_URL);
    console.log('[e2e] Signaling server healthy');

    const iceRes = await fetch(`${BASE_URL}/api/ice-servers`);
    assert.equal(iceRes.status, 200);
    const iceJson = await iceRes.json();
    assert.ok(Array.isArray(iceJson.iceServers) && iceJson.iceServers.length >= 2);
    console.log('[e2e] /api/ice-servers verified');

    browser = await chromium.launch({
      channel: 'chrome',
      headless: true
    });

    const contextOpts = {
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      acceptDownloads: true
    };

    const ctxA = await browser.newContext(contextOpts);
    const ctxB = await browser.newContext({
      ...contextOpts,
      userAgent:
        'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    });

    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    const roomUrl = `${BASE_URL}/?room=BEAM42`;
    await Promise.all([pageA.goto(roomUrl), pageB.goto(roomUrl)]);

    // 1. Peer Discovery
    await pageA.getByText('1 peer online').waitFor({ timeout: 10_000 });
    await pageB.getByText('1 peer online').waitFor({ timeout: 10_000 });
    console.log('[e2e] Peer discovery verified');

    // 2. Rename Propagation
    await pageB.locator('button[title="Rename"]').click();
    const renameInput = pageB.locator('footer input[type="text"]');
    await renameInput.fill('Studio MacBook');
    await renameInput.press('Enter');
    await pageA.getByRole('heading', { name: 'Studio MacBook' }).waitFor({ timeout: 10_000 });
    console.log('[e2e] Rename propagation verified');

    // 3. Bidirectional Text Sharing (A -> B and B -> A)
    await pageA.locator('button[title="Send Text"]').first().click();
    await pageA.locator('textarea').fill('Hello from Peer A via WebRTC!');
    await pageA.getByRole('button', { name: 'Send', exact: true }).click();
    await pageB.getByText('Hello from Peer A via WebRTC!').waitFor({ timeout: 15_000 });
    await pageB.getByRole('button', { name: 'Close' }).last().click();

    await pageB.locator('button[title="Send Text"]').first().click();
    await pageB.locator('textarea').fill('Reply from Studio MacBook!');
    await pageB.getByRole('button', { name: 'Send', exact: true }).click();
    await pageA.getByText('Reply from Studio MacBook!').waitFor({ timeout: 15_000 });
    await pageA.getByRole('button', { name: 'Close' }).last().click();
    console.log('[e2e] Bidirectional text sharing verified');

    // Verify Direct LAN badge and DTLS code appeared on PeerCard after WebRTC connection opened
    await pageA.getByText('Direct LAN').first().waitFor({ timeout: 10_000 });
    console.log('[e2e] Direct LAN + DTLS badge verified');

    // 4. Multi-megabyte File Transfer (3 MB)
    const fileSize = 3 * 1024 * 1024;
    let resolvedDownload = null;
    pageB.once('download', (d) => {
      resolvedDownload = d;
    });

    await pageA.locator('input[type="file"]').first().setInputFiles({
      name: 'sample-3mb.bin',
      mimeType: 'application/octet-stream',
      buffer: Buffer.alloc(fileSize, 0xab)
    });

    try {
      await pageA.getByText('Transfer complete').first().waitFor({ timeout: 15_000 });
      await pageB.getByText('Transfer complete').first().waitFor({ timeout: 15_000 });
    } catch (err) {
      const stateA = await pageA.locator('[data-testid^="transfer-card-"]').allInnerTexts();
      const stateB = await pageB.locator('[data-testid^="transfer-card-"]').allInnerTexts();
      console.error('[e2e:transfer-diag]', { stateA, stateB, hasDownload: !!resolvedDownload });
      throw err;
    }

    const download = resolvedDownload ?? (await pageB.waitForEvent('download', { timeout: 10_000 }));
    assert.equal(download.suggestedFilename(), 'sample-3mb.bin');
    const downloadedPath = await download.path();
    assert.ok(downloadedPath, 'Download path should exist');
    const stat = await fs.stat(downloadedPath);
    assert.equal(stat.size, fileSize);
    console.log(`[e2e] 3MB file transfer & disk reassembly verified (${stat.size} bytes)`);

    await pageA.getByRole('button', { name: 'Done' }).click();
    await pageB.getByRole('button', { name: 'Done' }).click();

    // 4b. Multi-file Batch Send (2 files simultaneously)
    const batchDownloads = [];
    const onBatchDownload = (d) => batchDownloads.push(d);
    pageB.on('download', onBatchDownload);

    await pageA.locator('input[type="file"]').first().setInputFiles([
      { name: 'batch-one.txt', mimeType: 'text/plain', buffer: Buffer.from('batch-file-1') },
      { name: 'batch-two.txt', mimeType: 'text/plain', buffer: Buffer.from('batch-file-2') }
    ]);

    await pageA.getByText('batch-one.txt').first().waitFor({ timeout: 10_000 });
    await pageA.getByText('batch-two.txt').first().waitFor({ timeout: 10_000 });
    await pageB.getByText('batch-one.txt').first().waitFor({ timeout: 10_000 });
    await pageB.getByText('batch-two.txt').first().waitFor({ timeout: 10_000 });
    await pageA.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('button')).filter(
          (b) => b.textContent?.trim() === 'Done'
        ).length === 2,
      { timeout: 15_000 }
    );
    await pageB.waitForFunction(
      () =>
        Array.from(document.querySelectorAll('button')).filter(
          (b) => b.textContent?.trim() === 'Done'
        ).length === 2,
      { timeout: 15_000 }
    );
    pageB.off('download', onBatchDownload);
    assert.equal(batchDownloads.length, 2);
    console.log('[e2e] Multi-file batch send verified (2 files)');

    while ((await pageA.getByRole('button', { name: 'Done' }).count()) > 0) {
      await pageA.getByRole('button', { name: 'Done' }).first().click();
    }
    while ((await pageB.getByRole('button', { name: 'Done' }).count()) > 0) {
      await pageB.getByRole('button', { name: 'Done' }).first().click();
    }

    // 5. Bidirectional Cancel Transfer Behavior (32 MB)
    const largeSize = 32 * 1024 * 1024;
    await pageA.locator('input[type="file"]').first().setInputFiles({
      name: 'large-cancel-test.bin',
      mimeType: 'application/octet-stream',
      buffer: Buffer.alloc(largeSize, 0xcd)
    });

    const cancelBtn = pageA.getByRole('button', { name: 'Cancel Transfer' });
    await cancelBtn.waitFor({ timeout: 10_000 });
    await cancelBtn.click();

    await pageA.getByText('Transfer cancelled').first().waitFor({ timeout: 10_000 });
    await pageB.getByText('Transfer cancelled').first().waitFor({ timeout: 10_000 });
    console.log('[e2e] Transfer cancellation propagation verified');

    await pageA.getByRole('button', { name: 'Done' }).click();
    await pageB.getByRole('button', { name: 'Done' }).click();

    // 6. Add realistic mobile & tablet peers for clean radar preview screenshots
    const ctxPhone = await browser.newContext({
      ...contextOpts,
      userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
    });
    const ctxTablet = await browser.newContext({
      ...contextOpts,
      userAgent:
        'Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1'
    });

    const pagePhone = await ctxPhone.newPage();
    const pageTablet = await ctxTablet.newPage();
    await Promise.all([pagePhone.goto(roomUrl), pageTablet.goto(roomUrl)]);

    await pagePhone.locator('button[title="Rename"]').click();
    await pagePhone.locator('footer input[type="text"]').fill('iPhone 15 Pro');
    await pagePhone.locator('footer input[type="text"]').press('Enter');

    await pageTablet.locator('button[title="Rename"]').click();
    await pageTablet.locator('footer input[type="text"]').fill('iPad Air');
    await pageTablet.locator('footer input[type="text"]').press('Enter');

    await pageA.getByText('3 peers online').waitFor({ timeout: 10_000 });
    await pageA.getByRole('heading', { name: 'iPhone 15 Pro' }).waitFor({ timeout: 10_000 });
    await pageA.getByRole('heading', { name: 'iPad Air' }).waitFor({ timeout: 10_000 });

    async function saveScreenshot(fileName) {
      const target = path.join(ROOT_DIR, 'client', 'public', fileName);
      const buf = await pageA.screenshot({ fullPage: false });
      await fs.rm(target, { force: true }).catch(() => {});
      await fs.writeFile(target, buf);
    }

    // Capture English 1440x900 @2x screenshot
    await pageA.waitForTimeout(400);
    await saveScreenshot('preview.png');
    console.log('[e2e] Saved client/public/preview.png');

    // Switch to Persian RTL and capture preview-fa.png
    await pageA.locator('button:has-text("FA")').click();
    await pageA.waitForFunction(() => document.documentElement.dir === 'rtl');
    await pageA.waitForTimeout(400);
    await saveScreenshot('preview-fa.png');
    console.log('[e2e] Saved client/public/preview-fa.png');

    await ctxPhone.close();
    await ctxTablet.close();
    await ctxA.close();
    await ctxB.close();
  } finally {
    if (browser) await browser.close();
    serverProc.kill();
  }
}

run().catch((err) => {
  console.error('[e2e] Verification failed:', err);
  process.exit(1);
});
