// Endpoints REST para la entidad principal "invoices" (historias H5.1 y H5.2):
//   GET    /api/invoices       200 lista
//   GET    /api/invoices/:id   200 detalle · 404 si no existe
//   POST   /api/invoices       201 creada  · 400 datos no válidos / cliente inexistente
//   PUT    /api/invoices/:id   200 editada · 400 · 404
//   DELETE /api/invoices/:id   204 borrada · 404
import { Router } from 'express';
import { z } from 'zod';
import type { OperationLog } from '../shared/operation-log.ts';
import { InvoiceInput } from './invoice.model.ts';
import { ClientNotFoundError, type InvoiceRepository } from './invoice.repository.ts';

const IdParam = z.coerce.number().int().positive();
const LimitQuery = z.coerce.number().int().min(1).max(500).default(100);

export function createInvoiceRouter(invoices: InvoiceRepository, opLog?: OperationLog): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const limit = req.query.limit !== undefined ? LimitQuery.parse(req.query.limit) : 100;
    res.json(await invoices.list(limit));
  });

  router.get('/:id', async (req, res) => {
    const invoice = await invoices.findById(IdParam.parse(req.params.id));
    if (!invoice) {
      res.status(404).json({ error: 'Factura no encontrada' });
      return;
    }
    res.json(invoice);
  });

  router.post('/', async (req, res) => {
    const input = InvoiceInput.parse(req.body);
    try {
      const created = await invoices.create(input);
      await opLog?.write({ action: 'create', entity: 'invoices', id: created.id });
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof ClientNotFoundError) {
        res.status(400).json({ error: 'Datos no válidos', issues: [{ message: error.message }] });
        return;
      }
      throw error;
    }
  });

  router.put('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const input = InvoiceInput.parse(req.body);
    try {
      const updated = await invoices.update(id, input);
      if (!updated) {
        res.status(404).json({ error: 'Factura no encontrada' });
        return;
      }
      await opLog?.write({ action: 'update', entity: 'invoices', id: updated.id });
      res.json(updated);
    } catch (error) {
      if (error instanceof ClientNotFoundError) {
        res.status(400).json({ error: 'Datos no válidos', issues: [{ message: error.message }] });
        return;
      }
      throw error;
    }
  });

  router.delete('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const removed = await invoices.remove(id);
    if (removed) {
      await opLog?.write({ action: 'delete', entity: 'invoices', id });
    }
    res.status(removed ? 204 : 404).end();
  });

  return router;
}
