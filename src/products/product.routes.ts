// Rutas HTTP para el catálogo de productos y conceptos facturables.
import { Router } from 'express';
import { ProductInput } from './product.model.ts';
import type { ProductRepository } from './product.repository.ts';

export function createProductRouter(products: ProductRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await products.list());
  });

  router.post('/', async (req, res) => {
    const input = ProductInput.parse(req.body);
    res.status(201).json(await products.create(input));
  });

  return router;
}
