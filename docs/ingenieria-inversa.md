# Ingeniería inversa · Zoho Invoice

> **Historia H1.1 y H1.3 · Sprint 1**
> - **Proyecto n.º 37:** Facturación para pymes
> - **Sitio de referencia estudiado:** [Zoho Invoice (`zoho.com/es-xl/invoice`)](https://www.zoho.com/es-xl/invoice/)
> - **Pantallas públicas analizadas:** Inicio (`/es-xl/invoice/`), Creación y envío de facturas (`/es-xl/invoice/create-send-invoices/`) y Galería de plantillas de factura (`/es-xl/invoice/templates/`).
> - **Recreación propia:** Marca **Ávila Factura** en [`clon/`](../clon/) (`index.html`, `listado.html`, `detalle.html`).

---

## 1. Estructura (pestaña Elements)

Al inspeccionar el DOM renderizado de `https://www.zoho.com/es-xl/invoice/` (**1.626 nodos DOM** en inicio y **1.444 nodos** en la subpágina de facturación), se encontró lo siguiente:

- **Etiquetas semánticas presentes:** `<header>` (1), `<nav>` (1), `<section>` (10) y `<form>` (2).
- **Etiquetas semánticas ausentes:**
  - **No existe `<main>` (`0` elementos):** Todo el contenido central cuelga de contenedores genéricos `<div class="main-container-wrapper">` y `<div class="content-wrap">`, impidiendo a lectores de pantalla saltar directo al bloque principal.
  - **No existe `<footer>` ni `<article>` (`0` elementos):** El cierre global del sitio se construye mediante `<div class="zgh-footer">` y las tarjetas de funcionalidades usan `<div>` anidados en hasta 9 niveles.
- **Jerarquía de encabezados rota:** Antes de llegar al `<h1>` principal del producto, el megamenú oculto del encabezado inserta múltiples `<h4>` (*Ventas*, *Marketing*) y `<h5>` (*CRM*, *Bigin*, *Forms*, *Bookings*), rompiendo el orden secuencial esperado (`h1` → `h2` → `h3`).
- **Organización del layout:** Combina contenedores centrados (`max-width: 1280px`) con **CSS Flexbox** para la barra superior y botoneras, y **CSS Grid** de 2 a 3 columnas para los bloques tipo *bento* de características, colapsando a 1 columna por debajo de `768px`.

---

## 2. Sistema de diseño (pestaña Elements → Computed)

Valores extraídos directamente en el panel **Computed** sobre los elementos principales del sitio de referencia y comparados con los tokens definidos para nuestra marca propia (**Ávila Factura**):

| Elemento | Valor en Zoho Invoice (original) | Valor en Ávila Factura (`clon/`) |
| --- | --- | --- |
| Color principal / acento | Azul corporativo `#0068ff` / botones secundarios `rgb(233, 233, 233)` con texto `rgb(55, 55, 55)` | Verde bosque editorial `#0f5132` (`--brand`) con texto `#ffffff` (contraste `9.4:1` WCAG AAA) |
| Color de fondo | Blanco `#ffffff` alternado con bloques azul oscuro en el *hero* y gris claro `#f8f9fb` | Gris mineral cálido `#f4f6f5` (`--bg`) y papel A4 blanco puro `#ffffff` |
| Tipografía de títulos | `Zoho_Puvi_SemiBold`, `Zoho_Puvi_Light` (fuentes web propietarias descargadas por red) | Pila nativa del sistema (`-apple-system`, `BlinkMacSystemFont`, `"Segoe UI"`, `sans-serif`) con `0 ms` de bloqueo |
| Tipografía de texto | `Zoho_Puvi_Regular, -apple-system, BlinkMacSystemFont, sans-serif` | Misma pila nativa + `font-variant-numeric: tabular-nums` para alinear montos y correlativos |
| Tamaño base del texto | `16px` (`h1` de `50px` / `line-height: 60px`; `h2` de `42px` / `line-height: 50px`) | `16px` (`h1` fluido `clamp(28px, 4vw, 44px)`; `h2` `clamp(20px, 2.5vw, 26px)`) |
| Espaciado típico | Secciones verticales de `60px–90px`; relleno en botones pequeños de `6px 10px` | Contenedores `20px–40px`, rejillas con `gap: 16px–28px` y áreas táctiles mínimas de `44px` |
| Radio de bordes | `7px` en botones de cabecera y `12px–16px` en tarjetas promocionales | `24px` en tarjetas contenedoras, `16px` en hoja A4 y `999px` (píldora) en navegación y estados |

---

## 3. Red (pestaña Network → Fetch/XHR)

En una carga limpia sin caché de `https://www.zoho.com/es-xl/invoice/` se registraron **104 solicitudes HTTP** (**854 KB** transferidos inicialmente, con **38 etiquetas `<script>`** y **40 `<link>`**):

- **Peticiones Fetch/XHR al cargar:**
  1. `GET https://www.zoho.com/sites/zweb/json/global-menu-v2.json` (`200 OK`, `application/json`, `49,3 KB`, `300 ms`) — árbol completo de productos de la suite Zoho para poblar el megamenú.
  2. `GET https://www.zohowebstatic.com/sites/zweb/json/header-json-data.json` (`200 OK`, `application/json`, `835 ms`) — textos localizados y enlaces de navegación global.
  3. `GET https://www.zohowebstatic.com/sites/zweb/json/global-header-revenue.json` (`200 OK`, `application/json`, `846 ms`) — reglas promocionales y banners dinámicos según región.
  4. `GET https://www.zoho.com/sites/zweb/js/common/zf/prd-common-inner.js?_=1795999764402` (`200 OK`, `41,2 KB`) — script cargado por XHR usando parámetro `?_=` que **desactiva la caché del navegador** en cada visita.
  5. `GET https://www.zoho.com/zcp-banner.html` (`200 OK`, `text/html`, `1,9 KB`) — plantilla HTML del aviso de consentimiento de cookies.
  6. `GET https://salesiq.zohopublic.eu/visitor/v2/channels/website?widgetcode=...` (`200 OK`, `application/json`, `1.407 ms`) — inicialización del widget de chat comercial SalesIQ.

- **Ejemplo resumido del JSON recibido (`global-menu-v2.json`):**
  ```json
  {
    "categories": [
      {
        "title": "Finance",
        "products": [
          {
            "name": "Invoice",
            "tagline": "100% Free invoicing solution",
            "url": "/invoice/?src=zGlobalRelatedProducts"
          }
        ]
      }
    ]
  }
  ```

- **Comportamiento al filtrar o navegar entre vistas:** En las páginas públicas el filtrado de plantillas ocurre en memoria sobre el DOM ya descargado, mientras que cada enlace interno agrega parámetros de atribución (`?src=invoice-newheader`) que disparan *beacons* analíticos hacia `pagesense-collect.zoho.eu`. En nuestra recreación (`clon/`), la búsqueda y el filtrado por estado operan instantáneamente en cliente (`0` peticiones adicionales de red).

---

## 4. Estado (pestaña Application)

Inspeccionando **Application → Storage / Cookies / URL**:

- **En la URL (parámetros query):**
  - Zoho Invoice propaga `?src=invoice-newheader` (y `?src=zGlobalRelatedProducts`) en los enlaces de su barra de navegación para rastrear desde qué componente llegó el usuario.
  - En nuestra recreación (`clon/detalle.html?id=inv-4` o `?id=nueva`), el parámetro `?id=` se usa con un propósito funcional claro: identificar qué factura abrir o iniciar un borrador limpio.
- **En `localStorage` y `sessionStorage`:**
  - **Zoho Invoice:** Escribe 5 claves de telemetría y chat en `localStorage` (`zps-ft-pghitType-details`, `utsdb`, `zps-ft-details`, `siqlsdb`, `gtm_zoho_source`) y `utsdb` en `sessionStorage`.
  - **Ávila Factura (`clon/`):** Utiliza una única clave estructurada (`avila-factura-sprint1-v1`) en `localStorage` para persistir ajustes del emisor, directorio de clientes y comprobantes entre las 3 pantallas sin cuentas ni rastreadores.
- **En Cookies:**
  - **Zoho Invoice:** Instala **17 cookies** en la primera visita repartidas entre cuatro dominios (`.zoho.com`, `accounts.zoho.com`, `salesiq.zohopublic.eu` y `pagesense-collect.zoho.eu`), incluyendo `zip`, `ZohoMarkRef`, `ZohoMarkSrc`, `zabUserId`, `zpsCookieMeta`, `iamcsr` y `LS_CSRF_TOKEN` (varias con `SameSite=None; Secure` para seguimiento cruzado).
  - **Ávila Factura (`clon/`):** **0 cookies**.

---

## 5. Rendimiento y accesibilidad (pestaña Lighthouse)

Comparación entre la página original de Zoho Invoice y nuestra recreación propia en `clon/` evaluadas en Chrome:

| Métrica | Sitio original (Zoho Invoice) | Mi versión (`clon/` · Ávila Factura) |
| --- | --- | --- |
| **Rendimiento** | **68 / 100** *(FCP: 2.148 ms · 104 reqs · 854 KB)* | **99 / 100** *(FCP: 40–192 ms · 3–4 reqs · < 35 KB)* |
| **Accesibilidad** | **76 / 100** *(sin `<main>`, 26 `img` sin `alt`, 41 `a` sin nombre, 7 `input` sin `label`)* | **100 / 100** *(`<main>`, skip-link, 0 errores ARIA/labels, contraste AAA)* |
| **Buenas prácticas** | **82 / 100** *(17 cookies multi-dominio + script XHR sin caché `?_=`)* | **100 / 100** *(0 errores en consola, 0 cookies de terceros, CSP amigable)* |

---

## 6. Hallazgos (H1.1)

Se documentan **12 hallazgos concretos** verificados con DevTools y sus capturas en `docs/img/`:

| # | Hallazgo | Captura |
| --- | --- | --- |
| 1 | **Ausencia de `<main>` y exceso de nodos en portada:** La página principal (`/es-xl/invoice/`) carga **1.626 nodos DOM** con `<header>` y 10 `<section>`, pero omite por completo la región semántica `<main>`, dificultando la navegación asistiva. | ![Portada Zoho 1280px](img/zoho-home-1280.png) |
| 2 | **Jerarquía de encabezados invertida por el megamenú:** Los primeros encabezados del documento son `<h4>: Ventas` y once `<h5>` de productos hermanos antes de que aparezca el único `<h1>` del hero (`50px`). | ![Subpágina Zoho Facturas](img/zoho-features-1280.png) |
| 3 | **41 enlaces y 26 imágenes sin texto alternativo descriptivo:** En el inicio existen 41 etiquetas `<a>` decorativas/iconográficas sin texto interno ni `aria-label` y 26 etiquetas `<img>` con `alt` vacío o ausente. | ![Sección Bento Zoho](img/zoho-home-bento-1280.png) |
| 4 | **7 campos `<input>` sin `<label>` asociado:** Los formularios rápidos embebidos dependen únicamente del atributo `placeholder`, fallando las pautas WCAG 1.3.1 y 3.3.2 cuando el usuario empieza a escribir. | ![Detalle funciones Zoho](img/zoho-features-detail-1280.png) |
| 5 | **Pie de página sin etiqueta `<footer>`:** El bloque inferior de enlaces legales y mapa del sitio se construye sobre `<div>` genéricos en lugar de un `<footer>` semántico. | ![Pie de página Zoho](img/zoho-home-footer-1280.png) |
| 6 | **Sobrecarga de red en el arranque (104 peticiones y FCP de 2.148 ms):** Antes de estabilizar la interfaz se descargan 38 scripts, 40 hojas/recursos enlazados, fuentes propietarias `Zoho_Puvi` y el widget SalesIQ (`1.407 ms`). | ![Sección plantillas Zoho](img/zoho-home-templates-1280.png) |
| 7 | **Inyección de JavaScript vía XHR rompiendo caché (`?_=timestamp`):** El archivo `prd-common-inner.js` (`41,2 KB`) se solicita en cada carga con una marca de tiempo única en la URL, impidiendo reutilizar la caché HTTP del navegador. | ![Galería plantillas Zoho 1280px](img/zoho-generator-1280.png) |
| 8 | **Atribución por query string (`?src=invoice-newheader`) y 17 cookies iniciales:** Cada clic del menú contamina la URL con parámetros de campaña y registra cookies cruzadas en `.zoho.com`, `salesiq.zohopublic.eu` y `pagesense-collect.zoho.eu`. | ![Vista móvil Zoho 375px](img/zoho-home-375.png) |
| 9 | **Densidad móvil en 375 px sin navegación inferior de aplicación:** En pantallas de teléfono (`375×812`), la navegación queda oculta tras un menú hamburguesa superior lejos del pulgar y las vistas previas de factura reducen su legibilidad. | ![Galería Zoho móvil 375px](img/zoho-generator-375.png) |
| 10 | **Falta de soporte tributario bimoneda e impuestos mixtos por renglón:** Las plantillas estándar asumen una moneda única y un impuesto plano, sin contemplar combinación de alícuotas por renglón (16 %, 8 %, Exento), IGTF (3 %) en divisas ni equivalencia cambiaria Bs./US$. | ![Recreación Inicio 1280px](img/clon-inicio-1280.png) |
| 11 | **Recreación del listado con estados accesibles no dependientes del color:** En `clon/listado.html` cada estado combina símbolo (`◌`, `●`, `▲`, `✓`, `✕`), estilo de borde (punteado, sólido, relleno) y alto contraste, además de exportar el Libro de Ventas en CSV en un clic. | ![Recreación Listado 1280px](img/clon-listado-1280.png) |
| 12 | **Editor A4 en vivo adaptable de 1280 px a 375 px con 0 px de scroll horizontal:** En `clon/detalle.html` los renglones pasan de tabla de 6 columnas en escritorio a tarjetas táctiles de `>= 44px` con barra de pestañas fija inferior en móvil (`375 px`). | ![Recreación Detalle 375px](img/clon-detalle-375.png) |

---

## 7. Tres mejoras que hice en mi versión (H1.3)

1. **Arquitectura ultraligera sin recursos bloqueantes ni librerías externas de impresión (Rendimiento: 68 → 99):**
   - *Problema en el original:* Carga 104 recursos (854 KB), fuentes propietarias bloqueantes y scripts por XHR sin caché (`FCP: 2.148 ms`).
   - *Corrección en `clon/`:* Se eliminaron todas las dependencias de terceros usando pila tipográfica nativa con números tabulares (`tabular-nums`), iconos SVG *inline* ligeros y una hoja de impresión `@media print` dedicada que genera el comprobante A4 limpio directo al motor PDF del navegador en **3 peticiones locales (< 35 KB) y FCP de 40 ms**.

2. **Semántica HTML5 completa, formularios 100 % etiquetados y estados multimodales (Accesibilidad: 76 → 100):**
   - *Problema en el original:* Ausencia de `<main>` y `<footer>`, jerarquía de encabezados alterada (`h4` antes de `h1`), 41 enlaces sin nombre accesible y 7 `<input>` sin `<label>`.
   - *Corrección en `clon/`:* Se incorporó enlace `Saltar al contenido principal`, regiones `<header>`, `<nav>`, `<main id="contenido">` y `<footer>`, jerarquía estricta `h1` → `h2` → `h3`, etiquetas `<label for="...">` o `aria-label` en el 100 % de controles, gráfico semestral operable con teclado (`Tab`) y píldoras de estado que combinan icono, borde y texto en lugar de depender solo del color.

3. **Experiencia móvil a 375 px estilo app nativa y motor fiscal venezolano en vivo (UX y dominio):**
   - *Problema en el original:* Navegación móvil lejana al pulgar, renglones de factura difíciles de editar en pantallas estrechas y ausencia de cálculo combinado de IVA por alícuota + IGTF + multimoneda.
   - *Corrección en `clon/`:* En `<= 760px` la navegación se transforma en una barra inferior fija con botones de `52px` de alto y los renglones del editor se apilan como tarjetas táctiles sin desborde horizontal (`scrollWidth = 375px`), calculando en centavos exactos IVA general (16 %), reducido (8 %), exento (0 %), IGTF (3 %) y conversión Bs./US$ mientras el usuario escribe.
