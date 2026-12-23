// Historia H5.2 · Log de operaciones con descriptores de archivo (Unidad 3).
//
// Abre el archivo UNA sola vez con `open` de 'node:fs/promises' en modo 'a' (append).
// El sistema operativo presta un FileHandle con su número de descriptor (`handle.fd`).
// Cada mutación de la API (crear, editar, borrar) escribe una línea JSON (JSONL) y,
// al apagar el servidor (SIGINT/SIGTERM), `close()` libera el descriptor.
import { mkdir, open, type FileHandle } from 'node:fs/promises';
import path from 'node:path';
import { logger } from './logger.ts';

export type OperationLogEntry = {
  action: string;
  entity: string;
  id?: number;
  detail?: string;
};

export type OperationLog = {
  readonly fd: number;
  readonly filePath: string;
  write(entry: OperationLogEntry): Promise<void>;
  close(): Promise<void>;
};

export async function openOperationLog(filePath: string): Promise<OperationLog> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const handle: FileHandle = await open(filePath, 'a');
  let closed = false;
  logger.debug(`Operation log abierto en ${filePath} (fd=${handle.fd})`);

  return {
    get fd(): number {
      return handle.fd;
    },
    get filePath(): string {
      return filePath;
    },
    async write(entry: OperationLogEntry): Promise<void> {
      if (closed) {
        throw new Error('No se puede escribir en un OperationLog ya cerrado');
      }
      const line = JSON.stringify({
        timestamp: new Date().toISOString(),
        ...entry,
      });
      await handle.write(`${line}\n`, null, 'utf8');
    },
    async close(): Promise<void> {
      if (closed) return;
      closed = true;
      await handle.close();
      logger.debug(`Operation log cerrado (fd=${handle.fd})`);
    },
  };
}
