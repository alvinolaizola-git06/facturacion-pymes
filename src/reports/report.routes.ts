// Rutas HTTP para el resumen financiero del panel.
import { Router } from 'express';
import type { ReportRepository } from './report.repository.ts';

export function createReportRouter(reports: ReportRepository): Router {
  const router = Router();

  router.get('/summary', async (_req, res) => {
    res.json(await reports.summary());
  });

  return router;
}
