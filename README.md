# Facturación para pymes

> Sistema web de facturación para pequeñas y medianas empresas con numeración correlativa y de control sin saltos, cálculo automático de IVA por línea e IGTF en divisas, multimoneda (US$ / Bs.), impresión en PDF A4 y libro de ventas en CSV.
> Proyecto n.º 37 del catálogo · Sitio de referencia: [Zoho Invoice](https://www.zoho.com/invoice/) · [PRD](docs/PRD.md) · URL publicada: *(pendiente — Sprint 5)*

Proyecto desarrollado para **Lenguaje de Programación · 2026**.
La guía completa de la actividad está en el repositorio del curso:
**https://github.com/Jeisonpernia/lenguaje-programacion**

---

## Qué resuelve

Las pymes suelen llevar su facturación en hojas de cálculo o formatos manuales propensos a errores de cálculo en alícuotas mixtas de IVA (general 16 %, reducido 8 %, exento), recargo de IGTF (3 %) en cobros en divisas, conversión a tasa Bs./US$ y saltos en los números correlativos. **Facturación para pymes** centraliza clientes, catálogo, emisión con vista previa en vivo, estados de cobro, descarga de PDF A4 y exportación del libro de ventas listo para contabilidad.

---

## Cómo levantar el entorno local

Antes de empezar necesitas Git, Node.js 24, Docker Desktop, VS Code y GitHub CLI instalados.

1. **Clonar el repositorio:**
   ```bash
   gh repo clone alvinolaizola-git06/facturacion-pymes
   cd facturacion-pymes
   ```
2. **Instalar dependencias:**
   ```bash
   npm install
   ```
3. **Crear archivo de variables de entorno:**
   ```bash
   cp .env.example .env
   ```
4. **Levantar PostgreSQL con Docker:**
   ```bash
   docker compose up -d --wait
   ```
5. **Ejecutar migraciones y datos de prueba:**
   ```bash
   npm run migrate
   npm run seed
   ```
6. **Arrancar el servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre **http://localhost:5173** en el navegador.
7. **Comprobar calidad y pruebas:**
   ```bash
   npm run check
   npm run test:integration
   ```

---

## Comandos principales

| Comando | Qué hace | Cuándo |
| --- | --- | --- |
| `npm run dev` | API (puerto 3000) y frontend (puerto 5173) con recarga automática | Mientras programas |
| `npm run check` | Lint + revisión de tipos + pruebas unitarias | **Antes de cada commit** |
| `npm test` | Solo pruebas unitarias | Mientras escribes estructuras y algoritmos |
| `npm run test:watch` | Pruebas unitarias en modo observador | Mientras escribes estructuras y algoritmos |
| `npm run test:integration` | Pruebas de la API contra PostgreSQL (`app_test`) | Al tocar la API o el SQL |
| `npm run test:e2e` | Pruebas en navegador real con Playwright | Antes de cerrar un sprint |
| `npm run migrate` | Aplica las migraciones pendientes | Después de crear una migración o hacer `git pull` |
| `npm run db:reset` | Reinicia la base local y aplica todas las migraciones | Cuando tu base local quedó desordenada |
| `npm run seed` | Carga registros de prueba | Después de `db:reset` |
| `npm run bench` | Benchmark de ordenamiento (H4.3) | Sprint 4 |
| `npm run build` | Construye el frontend para producción en `dist/` | CI y despliegue |
| `npm start` | Arranca en modo producción | Para probar el build |
| `npm run backlog` | Carga el backlog en Issues y GitHub Project | Sprint 0 |

---

## Arquitectura del proyecto (Screaming Architecture)

```
src/
  invoices/     emisión, numeración correlativa, cálculo de IVA/IGTF, estados y PDF
  clients/      gestión de clientes (razón social, RIF/C.I., domicilio fiscal, contacto)
  products/     catálogo de conceptos facturables y alícuotas de IVA por defecto
  settings/     configuración fiscal del emisor, prefijos, correlativos y tasa Bs./US$
  reports/      panel de indicadores (por cobrar, cobrado, IVA, IGTF) y libro de ventas CSV
  auth/         autenticación, sesiones y control de acceso por roles (Sprint 5)
  shared/       configuración, conexión PostgreSQL, logger, estruturas (E3) y algoritmos (E4)
  app/          servidor Express, manejo de señales y punto de entrada web
db/             migraciones SQL numeradas y semillas
docs/           PRD, ingeniería inversa, arquitectura, seguridad y ADRs
tests/          pruebas unitarias, de integración y E2E
```
