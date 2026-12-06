# Arquitectura · Screaming Architecture (`Facturación para pymes`)

Este proyecto aplica **Screaming Architecture** (arquitectura que grita, historia H2.1): al abrir `src/` se entiende de inmediato que el sistema es un **facturador fiscal para pymes** (*facturas, clientes, productos, ajustes fiscales, reportes tributarios y autenticación*), sin carpetas por capa técnica (`controllers`, `models` o `services`).

## Estructura real del proyecto

```
src/
├── invoices/                   ← ENTIDAD PRINCIPAL: emisión, correlativos, IVA/IGTF y estados
│   ├── invoice.model.ts        tipos estrictos, esquemas Zod y cálculo exacto en centavos
│   ├── invoice.repository.ts   SQL escrito a mano, parametrizado ($1, $2…) y transaccional
│   ├── invoice.routes.ts       API REST CRUD (/api/invoices: GET, POST, PUT, DELETE)
│   ├── invoice.api.ts          cliente HTTP tipado compartido con el frontend
│   └── invoice.view.ts         interfaz DOM segura (textContent) con vista previa en vivo
├── clients/                    ← Directorio fiscal de receptores (RIF, domicilio, contacto)
│   ├── client.model.ts
│   ├── client.repository.ts
│   ├── client.routes.ts
│   └── client.api.ts
├── products/                   ← Catálogo de bienes y servicios con alícuota IVA (16%, 8%, 0%)
│   ├── product.model.ts
│   ├── product.repository.ts
│   └── product.routes.ts
├── settings/                   ← Datos del emisor, prefijos, correlativos, IGTF y tasa Bs./US$
│   ├── settings.model.ts
│   ├── settings.repository.ts
│   └── settings.routes.ts
├── reports/                    ← Indicadores de cuentas por cobrar, IVA débito fiscal e IGTF
│   ├── report.model.ts
│   ├── report.repository.ts
│   └── report.routes.ts
├── auth/                       ← Usuarios y roles (admin / contador)
│   └── auth.model.ts
├── shared/                     ← Infraestructura reutilizable sin reglas de negocio
│   ├── config.ts               variables de entorno y modo DEBUG (H2.2)
│   ├── db.ts                   pool de conexiones PostgreSQL (pg)
│   ├── logger.ts               registro que silencia DEBUG en NODE_ENV=production
│   ├── http-client.ts          fetch tipado hacia /api
│   ├── operation-log.ts        log de operaciones con descriptores (Sprint 3)
│   ├── structures/             estructuras de datos propias escritas a mano (E3)
│   └── algorithms/             algoritmos de ordenamiento y búsqueda propios (E4)
└── app/                        ← Punto de ensamblaje y entrega web
    ├── server.ts               arranque HTTP y cierre ordenado (SIGINT / SIGTERM)
    ├── create-app.ts           monta /api/invoices, /api/clients, /api/products, /api/settings, /api/reports
    └── web/                    index.html, main.ts y styles.css empaquetados con Vite
```

## Flujo de datos y empaquetado de producción (H2.3)

```mermaid
flowchart LR
  B["Navegador (Usuario)"] -->|HTML + JS empaquetado| W["src/app/web/main.ts"]
  W --> V["src/invoices/invoice.view.ts<br/>invoice.api.ts"]
  V -->|JSON HTTP /api/*| R["Express create-app.ts<br/>*.routes.ts + Zod"]
  R --> P["*.repository.ts<br/>SQL parametrizado"]
  P -->|Transacciones BEGIN/COMMIT| DB[("PostgreSQL 17<br/>8 tablas")]
  R -. usa .-> SH["src/shared/<br/>config · logger · structures · algorithms"]
```

### Qué hace Vite durante `npm run build` (H2.3)

Cuando se ejecuta `npm run build` (en local o en GitHub Actions):
1. **Resolución y transpilación de TypeScript:** Vite toma `src/app/web/index.html` como punto de entrada, sigue el grafo de módulos ES (`main.ts` → `invoice.view.ts` → `invoice.api.ts` → `invoice.model.ts`) y elimina las anotaciones de tipos TypeScript para producir JavaScript estándar compatible con el navegador.
2. **Empaquetado (*bundling*) y *tree-shaking*:** Agrupa los módulos importados (incluyendo solo las funciones usadas de `zod` y del código propio) en pocos archivos optimizados para evitar decenas de peticiones HTTP en cascada.
3. **Minificación y *cache-busting* en `dist/web/`:** Comprime el JS y el CSS eliminando espacios/comentarios y agrega un *hash* de contenido al nombre de cada archivo (`assets/index-<hash>.js`, `assets/index-<hash>.css`), permitiendo que `src/app/create-app.ts` sirva `dist/web` directamente en producción con caché segura.

## Reglas verificadas automáticamente (`tests/unit/architecture.test.ts`)

1. En `src/` no existen carpetas técnicas (`controllers`, `models`, `services`, `routes`, `views`, `utils`…).
2. Cada carpeta de negocio define su contrato compartido en `*.model.ts`.
3. `src/shared/` no importa nada de ninguna funcionalidad del negocio.
4. Ninguna funcionalidad importa archivos de `src/app/`.
