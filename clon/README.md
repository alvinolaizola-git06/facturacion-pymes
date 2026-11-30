# Sprint 1 · Recreación con Marca Propia (`Ávila Factura`)

Recreación de 3 pantallas clave inspiradas en la experiencia de **Zoho Invoice** (Proyecto n.º 37 · *Facturación para pymes*), construidas desde cero en **HTML5 semántico, CSS puro y JavaScript puro** (0 dependencias externas), con marca propia (**Ávila Factura**) y adaptadas a la realidad tributaria local (correlativos, IVA 16 %/8 %/Exento, IGTF 3 % y multimoneda US$/Bs.).

## Pantallas incluidas

1. [`index.html`](./index.html) — **Inicio y Panel Financiero:** Presentación del producto con vista previa de comprobante fiscal, indicadores en vivo (cuentas por cobrar, cobrado, IVA débito fiscal e IGTF), facturas recientes y gráfico semestral navegable con teclado.
2. [`listado.html`](./listado.html) — **Listado de Facturas, Libro de Ventas y Clientes:** Filtros accesibles por estado (distinguidos por ícono + borde + contraste), búsqueda instantánea por razón social/RIF/correlativo, exportación en 1 clic del Libro de Ventas en CSV y registro rápido de clientes.
3. [`detalle.html`](./detalle.html) — **Detalle y Emisión con Vista Previa A4 en Vivo:** Editor interactivo de facturas con cálculo libre de errores de punto flotante, IVA por línea, recargo IGTF (3 %), conversión cambiaria Bs./US$, asignación de correlativo único e impresión nativa en A4 (`@media print`).

## Cómo probarlo

Abre `clon/index.html` directamente en cualquier navegador o con **Live Server** en VS Code y redimensiona entre **375 px** (móvil con barra inferior táctil) y **1280 px** (escritorio).
