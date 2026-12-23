// Arma la aplicación Express conectando todas las funcionalidades del negocio
// organizadas mediante Screaming Architecture (historias H2.1 y H5.1).
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { createClientRepository } from '../clients/client.repository.ts';
import { createClientRouter } from '../clients/client.routes.ts';
import { createInvoiceRepository } from '../invoices/invoice.repository.ts';
import { createInvoiceRouter } from '../invoices/invoice.routes.ts';
import { createProductRepository } from '../products/product.repository.ts';
import { createProductRouter } from '../products/product.routes.ts';
import { createReportRepository } from '../reports/report.repository.ts';
import { createReportRouter } from '../reports/report.routes.ts';
import { createSettingsRepository } from '../settings/settings.repository.ts';
import { createSettingsRouter } from '../settings/settings.routes.ts';
import type { Pool } from '../shared/db.ts';
import { logger } from '../shared/logger.ts';
import type { OperationLog } from '../shared/operation-log.ts';

const webDist = path.resolve(import.meta.dirname, '../../dist/web');

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Datos no válidos', issues: error.issues });
    return;
  }
  logger.error('Error no controlado', error);
  res.status(500).json({ error: 'Error interno del servidor' });
};

export function createApp({ pool, operationLog }: { pool: Pool; operationLog?: OperationLog }) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '250kb' }));

  app.use((req, _res, next) => {
    logger.debug(`${req.method} ${req.url}`);
    next();
  });

  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  // Rutas por funcionalidad del negocio (Screaming Architecture)
  app.use('/api/invoices', createInvoiceRouter(createInvoiceRepository(pool), operationLog));
  app.use('/api/clients', createClientRouter(createClientRepository(pool)));
  app.use('/api/products', createProductRouter(createProductRepository(pool)));
  app.use('/api/settings', createSettingsRouter(createSettingsRepository(pool)));
  app.use('/api/reports', createReportRouter(createReportRepository(pool)));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
