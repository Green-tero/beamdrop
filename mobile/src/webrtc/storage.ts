import { File, Paths } from 'expo-file-system/next';
import type { FileMetadata } from '../types';

export interface MobileReceiveWriter {
  readonly uri: string;
  write(offset: number, data: Uint8Array): Promise<void>;
  close(): Promise<string>;
  abort(): Promise<void>;
}

export function createMobileReceiveWriter(metadata: FileMetadata): MobileReceiveWriter {
  const safeName = metadata.name.replace(/[/\\?%*:|"<>]/g, '_');
  const file = new File(Paths.document, `${metadata.transferId.slice(0, 8)}-${safeName}`);
  if (file.exists) {
    file.delete();
  }
  file.create();

  const handle = file.open();
  let writeQueue: Promise<void> = Promise.resolve();
  let closed = false;

  return {
    uri: file.uri,
    write(offset: number, data: Uint8Array): Promise<void> {
      const chunkCopy = new Uint8Array(data.byteLength);
      chunkCopy.set(data);
      writeQueue = writeQueue.then(() => {
        if (closed) return;
        handle.offset = offset;
        handle.writeBytes(chunkCopy);
      });
      return writeQueue;
    },
    async close(): Promise<string> {
      await writeQueue;
      if (!closed) {
        closed = true;
        handle.close();
      }
      return file.uri;
    },
    async abort(): Promise<void> {
      closed = true;
      await writeQueue.catch(() => {});
      try {
        handle.close();
      } catch {
        // Ignore already-closed handle
      }
      try {
        if (file.exists) {
          file.delete();
        }
      } catch {
        // Ignore cleanup failure
      }
    }
  };
}
