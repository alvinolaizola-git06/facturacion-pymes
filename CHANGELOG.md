# Changelog

Todos los cambios relevantes por sprint se documentan en este archivo.

## [v0.1.0] - 2026-11-29 (Sprint 1 · Ingeniería inversa y PRD)

### Agregado
- Estudio de ingeniería inversa con DevTools sobre **Zoho Invoice** con 12 hallazgos y capturas reales en `docs/ingenieria-inversa.md` y `docs/img/` (H1.1).
- Recreación desde cero en `clon/` (`index.html`, `listado.html`, `detalle.html`, `styles.css`, `main.js`) con marca propia **Ávila Factura**, responsive en 375 px y 1280 px, cálculo en vivo de IVA por línea (16 %, 8 %, exento), IGTF (3 %) y multimoneda US$/Bs. (H1.2).
- Tres mejoras de rendimiento, accesibilidad WCAG y UX móvil frente al sitio de referencia con comparativa de métricas antes/después (H1.3).
- Modelo de datos inicial completo en `docs/PRD.md` con 7 tablas PostgreSQL y relación muchos a muchos `invoices ↔ tags` (H0.3).

## [v0.0.0] - 2026-11-29 (Sprint 0 · Entorno, repositorio y backlog)

### Agregado
- Configuración inicial del repositorio `facturacion-pymes` (Proyecto n.º 37), `docker-compose.yml`, `package.json`, `AGENTS.md` y borrador inicial del PRD.
- Carga de 45 historias en Issues y tablero GitHub Project público con 5 columnas y protección de `main`.
