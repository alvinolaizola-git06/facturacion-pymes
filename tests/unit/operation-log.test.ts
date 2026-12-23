// Pruebas unitarias del log de operaciones con descriptores de archivo (H5.2).
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { openOperationLog } from '../../src/shared/operation-log.ts';

describe('OperationLog con descriptores de archivo (H5.2)', () => {
  it('abre el archivo en modo append, expone fd válido, escribe líneas JSON y cierra el descriptor', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'oplog-test-'));
    const logPath = path.join(dir, 'operaciones.log');

    try {
      const log = await openOperationLog(logPath);
      expect(typeof log.fd).toBe('number');
      expect(log.fd).toBeGreaterThanOrEqual(0);

      await log.write({ action: 'create', entity: 'invoices', id: 101 });
      await log.write({ action: 'update', entity: 'invoices', id: 101 });
      await log.close();

      await expect(log.write({ action: 'delete', entity: 'invoices', id: 101 })).rejects.toThrow();

      const raw = await readFile(logPath, 'utf8');
      const lines = raw.trim().split('\n').map((l) => JSON.parse(l) as { action: string; entity: string; id: number });
      expect(lines).toHaveLength(2);
      expect(lines[0]).toMatchObject({ action: 'create', entity: 'invoices', id: 101 });
      expect(lines[1]).toMatchObject({ action: 'update', entity: 'invoices', id: 101 });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
