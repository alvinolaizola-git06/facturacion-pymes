// Rutas HTTP para consultar y actualizar ajustes del emisor.
import { Router } from 'express';
import { CompanySettingsInput } from './settings.model.ts';
import type { SettingsRepository } from './settings.repository.ts';

export function createSettingsRouter(settings: SettingsRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const current = await settings.get();
    if (!current) {
      res.status(404).json({ error: 'Ajustes del emisor no configurados' });
      return;
    }
    res.json(current);
  });

  router.put('/', async (req, res) => {
    const input = CompanySettingsInput.parse(req.body);
    res.json(await settings.upsert(input));
  });

  return router;
}
