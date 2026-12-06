// Rutas HTTP para el directorio de clientes.
import { Router } from 'express';
import { z } from 'zod';
import { ClientInput } from './client.model.ts';
import type { ClientRepository } from './client.repository.ts';

const IdParam = z.coerce.number().int().positive();

export function createClientRouter(clients: ClientRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await clients.list());
  });

  router.get('/:id', async (req, res) => {
    const found = await clients.findById(IdParam.parse(req.params.id));
    if (!found) {
      res.status(404).json({ error: 'Cliente no encontrado' });
      return;
    }
    res.json(found);
  });

  router.post('/', async (req, res) => {
    const input = ClientInput.parse(req.body);
    try {
      res.status(201).json(await clients.create(input));
    } catch (error) {
      const pgCode = (error as { code?: string }).code;
      if (pgCode === '23505') {
        res.status(409).json({ error: 'Ya existe un cliente registrado con ese RIF' });
        return;
      }
      throw error;
    }
  });

  return router;
}
