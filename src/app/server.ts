// Punto de entrada del servidor.
// Node.js ejecuta este archivo TypeScript directamente (borra los tipos al cargar).
import path from 'node:path';
import { loadConfig } from '../shared/config.ts';
import { createPool } from '../shared/db.ts';
import { logger } from '../shared/logger.ts';
import { openOperationLog } from '../shared/operation-log.ts';
import { createApp } from './create-app.ts';

const config = loadConfig();
const pool = createPool(config.databaseUrl);
const operationLog = await openOperationLog(path.resolve(process.cwd(), 'data/operaciones.log'));
const app = createApp({ pool, operationLog });

const server = app.listen(config.port, () => {
  logger.info(`API escuchando en http://localhost:${config.port} (operation-log fd=${operationLog.fd})`);
});

let closing = false;

function shutdown(signal: NodeJS.Signals): void {
  if (closing) return;
  closing = true;
  logger.info(`Recibida ${signal}: cerrando de forma ordenada…`);

  server.close(async (error) => {
    await operationLog.close();
    await pool.end();
    logger.info('Cierre limpio: descriptor de log, conexiones y servidor cerrados.');
    process.exit(error ? 1 : 0);
  });

  setTimeout(() => {
    logger.error('El cierre tardó demasiado; forzando la salida.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
