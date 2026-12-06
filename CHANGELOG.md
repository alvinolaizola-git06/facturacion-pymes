# Changelog

Todos los cambios relevantes por sprint se documentan en este archivo.

## [v0.2.0] - 2026-12-06 (Sprint 2 · Base de datos y API)

### Agregado
- **Modelo ER definitivo (H10.1):** 8 tablas PostgreSQL con relación muchos a muchos `invoices ↔ tags` documentadas en `docs/PRD.md`.
- **Migraciones SQL versionadas (H10.2):** `db/migrations/002_billing_schema.sql` y `003_drop_example_tasks.sql` con `PRIMARY KEY`, `FOREIGN KEY`, `NOT NULL`, `UNIQUE` y `CHECK`.
- **Semillas reproducibles de 10.000 registros (H10.3):** `db/seed.ts` adaptado con `generate_series` dentro de una transacción.
- **TypeScript estricto y modelos compartidos (H2.4):** Esquemas Zod y tipos en `*.model.ts` para `invoices`, `clients`, `products`, `settings`, `reports` y `auth` sin usar `any`.
- **Configuración por entorno y modo DEBUG (H2.2):** Silenciado estricto de `logger.debug` cuando `NODE_ENV=production`.
- **Build de producción con Vite (H2.3):** Empaquetado en `dist/web/` publicado como artefacto en GitHub Actions y documentado en `docs/arquitectura.md`.
- **API REST principal `/api/invoices` (H5.1):** CRUD completo con SQL parametrizado, transacciones, cálculo de IVA/IGTF en centavos y pruebas de integración contra PostgreSQL real.
- **Screaming Architecture completa (H2.1):** Interfaz web en TypeScript conectada a PostgreSQL, pruebas E2E en Playwright y eliminación de la funcionalidad de ejemplo `src/tasks`.

## [v0.1.0] - 2026-11-29 (Sprint 1 · Ingeniería inversa y PRD)

### Agregado
- Estudio de ingeniería inversa con DevTools sobre **Zoho Invoice** con 12 hallazgos y capturas reales en `docs/ingenieria-inversa.md` y `docs/img/` (H1.1).
- Recreación desde cero en `clon/` (`index.html`, `listado.html`, `detalle.html`, `styles.css`, `main.js`) con marca propia **Ávila Factura**, responsive en 375 px y 1280 px (H1.2).
- Tres mejoras de rendimiento, accesibilidad WCAG y UX móvil frente al sitio de referencia (H1.3).
- Modelo de datos inicial en `docs/PRD.md` (H0.3).

## [v0.0.0] - 2026-11-29 (Sprint 0 · Entorno, repositorio y backlog)

### Agregado
- Configuración inicial del repositorio `facturacion-pymes` (Proyecto n.º 37), `docker-compose.yml`, `package.json`, `AGENTS.md` y borrador inicial del PRD.
- Carga de 45 historias en Issues y tablero GitHub Project público con 3 vistas, 5 columnas y protección de `main`.
