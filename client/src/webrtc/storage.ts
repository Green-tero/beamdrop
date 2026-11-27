import type { FileMetadata } from '../types';

export interface ReceiveWriter {
  write(offset: number, data: Uint8Array): Promise<void>;
  close(): Promise<void>;
  abort(): Promise<void>;
}

interface SaveFilePickerWindow extends Window {
  showSaveFilePicker?: (options?: { suggestedName?: string }) => Promise<FileSystemFileHandle>;
}

export function supportsFilePicker(): boolean {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
}

export async function saveWithFilePicker(blob: Blob, suggestedName: string): Promise<boolean> {
  const win = typeof window !== 'undefined' ? (window as SaveFilePickerWindow) : undefined;
  if (!win?.showSaveFilePicker) return false;

  const handle = await win.showSaveFilePicker({ suggestedName });
  const writable = await handle.createWritable();
  await blob.stream().pipeTo(writable);
  return true;
}

function triggerFileDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  setTimeout(() => {
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  }, 5000);
}

function toArrayBuffer(data: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  return copy.buffer;
}

class WritableStreamReceiveWriter implements ReceiveWriter {
  private writtenOffset = 0;

  constructor(
    private readonly writable: FileSystemWritableFileStream,
    private readonly onFinalize: () => Promise<void>,
    private readonly onAbortCleanup: () => Promise<void>
  ) {}

  async write(offset: number, data: Uint8Array): Promise<void> {
    if (offset !== this.writtenOffset) {
      await this.writable.seek(offset);
    }
    await this.writable.write(toArrayBuffer(data));
    this.writtenOffset = offset + data.byteLength;
  }

  async close(): Promise<void> {
    await this.writable.close();
    await this.onFinalize();
  }

  async abort(): Promise<void> {
    await this.writable.abort().catch(() => {});
    await this.onAbortCleanup().catch(() => {});
  }
}

class MemoryFallbackWriter implements ReceiveWriter {
  private chunks: ArrayBuffer[] = [];

  constructor(private readonly metadata: FileMetadata) {}

  async write(_offset: number, data: Uint8Array): Promise<void> {
    this.chunks.push(toArrayBuffer(data));
  }

  async close(): Promise<void> {
    const blob = new Blob(this.chunks, { type: this.metadata.mimeType });
    this.chunks = [];
    triggerFileDownload(blob, this.metadata.name);
  }

  async abort(): Promise<void> {
    this.chunks = [];
  }
}

export async function createReceiveWriter(
  metadata: FileMetadata,
  options?: { useSavePicker?: boolean }
): Promise<ReceiveWriter> {
  const win = typeof window !== 'undefined' ? (window as SaveFilePickerWindow) : undefined;

  if (options?.useSavePicker && win?.showSaveFilePicker) {
    try {
      const handle = await win.showSaveFilePicker({ suggestedName: metadata.name });
      const writable = await handle.createWritable();
      return new WritableStreamReceiveWriter(
        writable,
        async () => {},
        async () => {}
      );
    } catch (err: unknown) {
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'AbortError') {
        throw err;
      }
    }
  }

  if (typeof navigator !== 'undefined' && navigator.storage?.getDirectory) {
    try {
      const root = await navigator.storage.getDirectory();
      const safeName = metadata.name.replace(/[/\\?%*:|"<>]/g, '_');
      const tempName = `beamdrop-${metadata.transferId}-${safeName}`;
      const handle = await root.getFileHandle(tempName, { create: true });

      if (typeof handle.createWritable === 'function') {
        const writable = await handle.createWritable();
        return new WritableStreamReceiveWriter(
          writable,
          async () => {
            const diskFile = await handle.getFile();
            triggerFileDownload(diskFile, metadata.name);
            setTimeout(() => {
              root.removeEntry(tempName).catch(() => {});
            }, 60_000);
          },
          async () => {
            await root.removeEntry(tempName).catch(() => {});
          }
        );
      }
    } catch {
      // OPFS is unavailable in non-secure HTTP LAN origins or restricted private tabs
    }
  }

  return new MemoryFallbackWriter(metadata);
}
