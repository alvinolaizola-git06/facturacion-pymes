# Facturación para pymes (`Ávila Factura`)

> Sistema web de facturación para pequeñas y medianas empresas con numeración correlativa y de control sin saltos, cálculo automático de IVA por línea e IGTF en divisas, multimoneda (US$ / Bs.), impresión en PDF A4 y libro de ventas en CSV.
> Proyecto n.º 37 del catálogo · Sitio de referencia: [Zoho Invoice](https://www.zoho.com/es-xl/invoice/) · [PRD](docs/PRD.md) · [Ingeniería inversa](docs/ingenieria-inversa.md) · URL publicada: *(pendiente — Sprint 5)*

Proyecto desarrollado para **Lenguaje de Programación · 2026**.
La guía completa de la actividad está en el repositorio del curso:
**https://github.com/Jeisonpernia/lenguaje-programacion**

---

## Sprint 1 · Comparación lado a lado (Sitio de referencia vs. Recreación propia)

Recreación funcional en HTML, CSS y JavaScript puro dentro de [`clon/`](clon/) bajo la marca propia **Ávila Factura**, evaluada a **1280 px** (escritorio) y **375 px** (móvil). El análisis técnico completo con los 12 hallazgos de DevTools y las 3 mejoras implementadas se encuentra en [`docs/ingenieria-inversa.md`](docs/ingenieria-inversa.md).

### Escritorio (1280 px)

| Pantalla | Sitio de referencia (Zoho Invoice) | Mi recreación (`clon/` · Ávila Factura) |
| --- | --- | --- |
| **1. Inicio y resumen** | ![Zoho Inicio 1280px](docs/img/zoho-home-1280.png) | ![Ávila Factura Inicio 1280px](docs/img/clon-inicio-1280.png) |
| **2. Listado y gestión de facturas** | ![Zoho Facturas 1280px](docs/img/zoho-features-1280.png) | ![Ávila Factura Listado 1280px](docs/img/clon-listado-1280.png) |
| **3. Comprobantes y emisión A4** | ![Zoho Plantillas 1280px](docs/img/zoho-generator-1280.png) | ![Ávila Factura Detalle 1280px](docs/img/clon-detalle-1280.png) |

### Móvil (375 px)

| Pantalla | Sitio de referencia (Zoho Invoice · 375 px) | Mi recreación (`clon/` · 375 px) |
| --- | --- | --- |
| **Inicio** | ![Zoho Inicio 375px](docs/img/zoho-home-375.png) | ![Ávila Factura Inicio 375px](docs/img/clon-inicio-375.png) |
| **Listado / Plantillas** | ![Zoho Plantillas 375px](docs/img/zoho-generator-375.png) | ![Ávila Factura Listado 375px](docs/img/clon-listado-375.png) |
| **Emisión y vista previa A4** | ![Zoho Facturas 375px](docs/img/zoho-features-375.png) | ![Ávila Factura Detalle 375px](docs/img/clon-detalle-375.png) |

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
   Abre **http://localhost:5173** en el navegador (o abre `clon/index.html` con Live Server para explorar la recreación del Sprint 1).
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
clon/           Sprint 1: recreación funcional de 3 pantallas en HTML, CSS y JS puro
src/
  invoices/     emisión, numeración correlativa, cálculo de IVA/IGTF, etiquetas, estados y PDF
  clients/      gestión de clientes (razón social, RIF/C.I., domicilio fiscal, contacto)
  products/     catálogo de conceptos facturables y alícuotas de IVA por defecto
  settings/     configuración fiscal del emisor, prefijos, correlativos y tasa Bs./US$
  reports/      panel de indicadores (por cobrar, cobrado, IVA, IGTF) y libro de ventas CSV
  auth/         autenticación, sesiones y control de acceso por roles (Sprint 5)
  shared/       configuración, conexión PostgreSQL, logger, estructuras (E3) y algoritmos (E4)
  app/          servidor Express, manejo de señales y punto de entrada web
db/             migraciones SQL numeradas y semillas
docs/           PRD, ingeniería inversa, arquitectura, seguridad y ADRs
tests/          pruebas unitarias, de integración y E2E
```
