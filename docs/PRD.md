# PRD · Facturación para pymes

> Documento de requisitos del producto (Product Requirements Document).
> Historia H0.3 · Sprint 0.

| Campo | Valor |
| --- | --- |
| Alumno | Alvin Olaizola (`@alvinolaizola-git06`) |
| Proyecto n.º | 37 — Facturación para pymes |
| Sitio de referencia | [Zoho Invoice](https://www.zoho.com/invoice/) |
| Compañero revisor | Por asignar |
| URL desplegada | *(se completa en el Sprint 5)* |

## 1. Problema

Pequeñas y medianas empresas venezolanas (comercios, estudios profesionales, distribuidoras y prestadores de servicios) suelen emitir sus facturas usando hojas de cálculo o formatos manuales desconectados. Esto genera errores constantes al combinar líneas con distintas alícuotas de IVA (general 16 %, reducido 8 % y exento), calcular el recargo del IGTF (3 %) en pagos recibidos en divisas, mostrar la equivalencia en bolívares a la tasa del día y mantener sin saltos ni duplicados el número de factura y el número de control. Al cierre de cada mes, consolidar el libro de ventas para el contador exige horas de transcripción manual y aumenta el riesgo de inconsistencias fiscales.

## 2. Usuarios

- **Usuario principal — Dueño o administrador de pyme:** Emite facturas a diario desde una computadora portátil (1280 px) o desde el teléfono móvil (375 px), registra clientes con su RIF o cédula, revisa de un vistazo cuánto dinero tiene pendiente por cobrar o vencido y envía cada factura en formato PDF A4.
- **Usuario secundario — Contador o asistente administrativo:** Consulta las facturas emitidas, pagadas y anuladas de un período fiscal, verifica el acumulado de IVA débito fiscal e IGTF y exporta el libro de ventas en CSV listo para su revisión y declaración.

## 3. Objetivo y métrica de éxito

«El administrador de una pyme crea y emite una factura completa —con número correlativo y de control únicos, desglose exacto de IVA por línea, IGTF, equivalente cambiario y PDF A4 descargable— en menos de 60 segundos y con 0 errores aritméticos».

## 4. Alcance del MVP

Funcionalidades que SÍ entran este semestre:

1. **Gestión de facturas y cálculo fiscal en vivo:** Creación de borradores, vista previa en tiempo real, múltiples líneas con descuento porcentual, IVA por línea (general, reducido 8 % y exento), cálculo opcional de IGTF (3 %), multimoneda (`USD` / `VES`) con tasa de cambio referencial, cambio de estados (`borrador`, `emitida`, `vencida`, `pagada`, `anulada`) y duplicación de facturas.
2. **Numeración correlativa atómica e impresión PDF:** Asignación secuencial sin repetición de N.º de factura y N.º de control respaldada en archivo/transacción al momento de emitir (incluso si luego se anula), y generación de comprobante PDF en formato A4 listo para imprimir o compartir.
3. **Directorio de clientes:** Registro, edición, búsqueda y consulta rápida de clientes con razón social o nombre, RIF/C.I., domicilio fiscal, teléfono y correo electrónico, conservando una instantánea (`snapshot`) de los datos fiscales en cada factura emitida.
4. **Catálogo de productos y conceptos facturables:** Mantenimiento de conceptos recurrentes (bienes o servicios) con precio unitario de referencia y alícuota de IVA predeterminada para autocompletar líneas al facturar.
5. **Configuración fiscal del emisor:** Panel de ajustes de la empresa (razón social, RIF, domicilio fiscal, contacto, prefijos y próximos números de factura y control, porcentajes por defecto de IVA e IGTF, moneda predeterminada, tasa Bs./US$ y condiciones de pago).
6. **Panel financiero y libro de ventas en CSV:** Tablero con indicadores de cuentas por cobrar, facturas vencidas, total cobrado en el mes, IVA débito fiscal, IGTF acumulado, gráfico de evolución de los últimos 6 meses y exportación/importación CSV del libro de ventas.
7. **Autenticación y roles de usuario:** Inicio de sesión con contraseña hasheada y control de permisos entre rol `admin` (emite, anula y configura ajustes) y rol `contador` / `lectura` (consulta y exporta reportes).

### Funcionalidades → carpetas de `src/` (screaming architecture)

Cada funcionalidad del alcance corresponde a una carpeta de dominio en inglés y en plural dentro de `src/`:

| Funcionalidad | Carpeta |
| --- | --- |
| Emisión de facturas, numeración correlativa, cálculo IVA/IGTF, estados y PDF | `src/invoices` |
| Directorio de clientes y datos fiscales (RIF / C.I.) | `src/clients` |
| Catálogo de productos y conceptos facturables | `src/products` |
| Configuración fiscal del emisor, tasas y correlativos | `src/settings` |
| Panel financiero de indicadores y libro de ventas en CSV | `src/reports` |
| Autenticación, sesiones y control de roles | `src/auth` |

## 5. Fuera de alcance

Lo que NO se construirá en este semestre:

- Integración directa con máquinas fiscales físicas o imprentas digitales homologadas ante el SENIAT.
- Pasarelas de cobro electrónico automático con tarjetas bancarias o Pago Móvil interbancario.
- Contabilidad general completa (libro diario, libro mayor, nómina o retenciones de ISLR).
- Facturación recurrente programada por correo electrónico automático.

## 6. Requisitos funcionales

| ID | Requisito | Prioridad |
| --- | --- | --- |
| RF-01 | Configurar los datos fiscales del emisor (razón social, RIF, domicilio, prefijos, próximos correlativos de factura y control, IVA general, IGTF y tasa Bs./US$). | Alta |
| RF-02 | Crear, listar, buscar, editar y eliminar clientes validando nombre obligatorio y formato de identificación fiscal (RIF / C.I.). | Alta |
| RF-03 | Gestionar un catálogo de productos/conceptos con descripción, precio base y tipo de alícuota de IVA (`general`, `reducido`, `exento`). | Media |
| RF-04 | Crear y guardar facturas en estado `borrador` con una o más líneas de detalle, descuento global (%) y vista previa en vivo antes de consumir numeración. | Alta |
| RF-05 | Calcular automáticamente por factura: subtotal bruto, descuento, base imponible gravada, monto exento, IVA desglosado por alícuota, IGTF sobre divisas, total a pagar y equivalente en Bs. según la tasa indicada. | Alta |
| RF-06 | Emitir una factura asignando de forma atómica y correlativa un N.º de factura y un N.º de control únicos, congelando los datos fiscales del cliente al momento de la emisión. | Alta |
| RF-07 | Gestionar el ciclo de vida de la factura (`borrador` → `emitida` → `pagada` o `anulada`, y detección automática de `vencida` según fecha de vencimiento), conservando el correlativo de las facturas anuladas. | Alta |
| RF-08 | Generar y descargar en formato PDF A4 cualquier factura emitida, pagada o anulada con todos sus datos fiscales y desglose tributario. | Alta |
| RF-09 | Filtrar, buscar (< 100 ms en 10.000 registros) y ordenar facturas por fecha, monto total, número correlativo o estado usando los algoritmos propios del proyecto. | Media |
| RF-10 | Mostrar el panel resumen (por cobrar, cobrado del mes, IVA débito fiscal, IGTF y gráfico semestral) y exportar el libro de ventas en formato CSV. | Media |

## 7. Requisitos no funcionales

- **Responsive (móvil primero):** Interfaz adaptable y usable sin desbordes horizontales en 375 px (teléfono) y 1280 px (escritorio), con barra inferior táctil en móvil.
- **Accesibilidad y calidad web:** Puntaje Lighthouse ≥ 90 en Accesibilidad y Buenas prácticas; diferenciación de estados de factura mediante forma, borde e iconografía además del contraste.
- **Estabilidad:** 0 errores en la consola del navegador y manejo explícito de errores HTTP en la API validada con Zod.
- **Rendimiento y escalabilidad:** Operación fluida con 10.000 registros de prueba en búsquedas (< 100 ms), ordenamientos y generación del libro de ventas.
- **Precisión monetaria:** Cálculos redondeados de forma consistente a 2 decimales (o aritmética en céntimos) para evitar discrepancias de punto flotante entre líneas, IVA, IGTF y total.

## 8. Modelo de datos

Diagrama entidad-relación inicial en PostgreSQL:

```mermaid
erDiagram
  USER ||--o{ INVOICE : crea
  CLIENT ||--o{ INVOICE : recibe
  INVOICE ||--|{ INVOICE_LINE : contiene
  PRODUCT ||--o{ INVOICE_LINE : referencia

  COMPANY_SETTINGS {
    int id PK
    text legal_name
    text rif
    text fiscal_address
    text phone
    text email
    text invoice_prefix
    int invoice_pad
    int next_invoice_number
    text control_prefix
    int next_control_number
    numeric iva_default_rate
    numeric igtf_rate
    text default_currency
    numeric exchange_rate
    text payment_terms
    timestamptz updated_at
  }

  USER {
    int id PK
    text email UK
    text password_hash
    text full_name
    text role
    timestamptz created_at
  }

  CLIENT {
    int id PK
    text name
    text rif
    text address
    text email
    text phone
    timestamptz created_at
  }

  PRODUCT {
    int id PK
    text code UK
    text description
    numeric unit_price
    numeric iva_rate
    boolean active
    timestamptz created_at
  }

  INVOICE {
    int id PK
    text invoice_number UK
    text control_number UK
    text status
    int client_id FK
    int created_by FK
    text client_name_snap
    text client_rif_snap
    text client_address_snap
    date issue_date
    date due_date
    date paid_date
    text currency
    numeric exchange_rate
    numeric discount_pct
    boolean igtf_enabled
    numeric igtf_rate
    numeric subtotal_cents
    numeric taxable_cents
    numeric exempt_cents
    numeric iva_cents
    numeric igtf_cents
    numeric total_cents
    text notes
    timestamptz created_at
  }

  INVOICE_LINE {
    int id PK
    int invoice_id FK
    int product_id FK
    int position
    text description
    numeric quantity
    numeric unit_price_cents
    numeric iva_rate
    numeric line_total_cents
  }
```

**Restricciones clave en PostgreSQL:**
- `invoices.invoice_number` e `invoices.control_number`: `UNIQUE` (permiten `NULL` únicamente mientras `status = 'borrador'`).
- `invoices.status`: `CHECK (status IN ('borrador', 'emitida', 'pagada', 'anulada'))`.
- `invoices.currency`: `CHECK (currency IN ('USD', 'VES'))`.
- `invoice_lines.quantity > 0` y `invoice_lines.unit_price_cents >= 0`.
- Emisión de factura ejecutada dentro de una transacción (`BEGIN … COMMIT`) que inserta/actualiza cabecera, líneas y correlativo sin condiciones de carrera.

## 9. Reto técnico distintivo

**Reto asignado en el catálogo (Proyecto n.º 37 · H9.1):** *Numeración correlativa en archivo + IVA e IGTF + impresión PDF.*

**Cómo lo voy a resolver:**
1. **Numeración correlativa persistente con descriptores de archivo:** Implementaré un gestor de secuencia fiscal que abre con `fs.open` un archivo de control de correlativos, lee y actualiza de forma atómica y sincronizada (`fsync`) el próximo número de factura y de control junto con un registro de auditoría en disco, coordinado con una transacción PostgreSQL (`SELECT … FOR UPDATE`) y cierre ordenado ante señales `SIGINT` / `SIGTERM` para impedir números duplicados o perdidos incluso ante cierres abruptos o peticiones simultáneas.
2. **Motor determinista de cálculo tributario (IVA por alícuota + IGTF + multimoneda):** Trabajaré los importes en centavos enteros para calcular sin errores de coma flotante el descuento proporcional por línea, separar bases imponibles gravadas (16 % y 8 %) de montos exentos (0 %), aplicar el IGTF (3 %) sobre cobros en divisas y calcular el equivalente en bolívares a la tasa configurada.
3. **Generación e impresión de factura en PDF A4:** Construiré una vista y generador de documento A4 con maquetación limpia lista para descarga en PDF e impresión directa, respetando el encabezado fiscal del emisor, el `snapshot` inmutable del receptor, la tabla de renglones y el cuadro resumen de impuestos.

## 10. Riesgos y preguntas abiertas

- **Errores de redondeo entre líneas y totales:** Si el descuento porcentual genera fracciones de centavo, ¿se redondea por línea o sobre el subtotal por alícuota? *Mitigación:* documentar la regla contable adoptada en un ADR y cubrir los casos borde con pruebas unitarias.
- **Concurrencia al emitir dos facturas al mismo tiempo:** Dos pestañas o solicitudes simultáneas podrían intentar tomar el mismo correlativo. *Mitigación:* serializar la reserva del número en el servicio de archivo + transacción SQL y probarlo con peticiones concurrentes en `tests/integration`.
- **Sincronización entre archivo de correlativo y PostgreSQL en despliegue efímero (Render):** En contenedores sin disco persistente, al reiniciar se debe reconciliar el contador del archivo con `MAX(invoice_number)` en PostgreSQL al arrancar el servidor.
