# SDD — Módulo 5: Despiece B2B Automatizado, Layouts Excel (16 Columnas) y Hojas de Remisión

- **ID Documento**: SDD-MOD-005
- **Módulo**: Asignación Física B2B por Sucursal / CEDIS, Layout MLS/Coppel y Remisión con Sello
- **Versión**: 3.0 (3 Canales B2B, Ingesta Real Excel, 5 Sub-pestañas Coppel, Limpieza Segura y Formatos Carta PDF)
- **Estado**: Aprobado y Verificado E2E
- **ADR Relacionado**: [ADR-0001](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0001-sdop-hexagonal-bridge-architecture.md), [ADR-0002](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0002-modal-first-crud-ux-cognitive-load-reduction.md)

---

## 1. Plan de Reutilización (Audit-First)
- **Entidades Existentes**: Extiende `PedidoB2B.java`, `RemisionEntrega.java`.
- **Puertos Frontend**: `src/app/modules/coppel/ports/coppel.repository.ts`.
- **Adaptadores**: `CoppelLocalStorageAdapter` y `CoppelHttpAdapter`.
- **Controlador Spring Boot**: `com.martela.coppel.infrastructure.rest.DespieceB2BController`.

---

## 2. Migración SQL DDL (Flyway / PostgreSQL)

```sql
-- 1. Centros Logísticos y Sucursales B2B
CREATE TABLE IF NOT EXISTS clientes_centros_logisticos (
    id_centro SERIAL PRIMARY KEY,
    cliente_nombre VARCHAR(80) NOT NULL DEFAULT 'COPPEL_SA_DE_CV',
    tienda_id VARCHAR(30) UNIQUE NOT NULL,
    numero_sucursal VARCHAR(20) NOT NULL,
    nombre VARCHAR(120) NOT NULL,
    ciudad VARCHAR(80) NOT NULL,
    direccion TEXT,
    activo BOOLEAN DEFAULT TRUE
);

-- 2. Salidas / Remisiones de Despiece por Sucursal
CREATE TABLE IF NOT EXISTS salidas_remisiones (
    id_remision SERIAL PRIMARY KEY,
    folio_remision VARCHAR(50) UNIQUE NOT NULL,
    order_id VARCHAR(50) NOT NULL,
    id_centro INT NOT NULL REFERENCES clientes_centros_logisticos(id_centro),
    sello_seguridad_bolsa VARCHAR(50) NOT NULL,
    factura_sae VARCHAR(50) NOT NULL,
    total_piezas INT NOT NULL CHECK (total_piezas > 0),
    peso_bolsa_verificado_g NUMERIC(10,2) NOT NULL,
    estatus VARCHAR(30) NOT NULL DEFAULT 'LISTO_RUTA' 
        CHECK (estatus IN ('EN_PREPARACION', 'LISTO_RUTA', 'EN_TRANSITO', 'ENTREGADA', 'CON_INCIDENCIA')),
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Detalle de Sub-piezas Asignadas a la Remisión
CREATE TABLE IF NOT EXISTS salida_piezas_detalle (
    id_detalle SERIAL PRIMARY KEY,
    id_remision INT NOT NULL REFERENCES salidas_remisiones(id_remision) ON DELETE CASCADE,
    id_pieza VARCHAR(50) NOT NULL REFERENCES piezas_inventario_individual(id_pieza),
    sku_14 VARCHAR(14) NOT NULL,
    modelo_martela VARCHAR(50) NOT NULL,
    peso_bruto_g NUMERIC(8,4) NOT NULL,
    peso_neto_oro_g NUMERIC(8,4) NOT NULL,
    costo_mo NUMERIC(10,2) NOT NULL,
    costo_metal NUMERIC(10,2) NOT NULL,
    total_martela NUMERIC(10,2) NOT NULL,
    precio_publico_iva NUMERIC(10,2) NOT NULL,
    gramos_oro_fino NUMERIC(8,5) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_salidas_order_id ON salidas_remisiones(order_id);
```

---

## 3. Especificación Estricta del Layout Excel de 16 Columnas (MLS / Coppel)
El generador SheetJS (`exportLayoutExcel16Cols`) exporta con exactitud matemática las 16 columnas requeridas por los departamentos de auditoría de Coppel y Montepío:

| # | Nombre de Columna Oficial | Tipo de Dato | Fuente / Regla |
| :---: | :--- | :--- | :--- |
| **1** | `#` | Entero | Número consecutivo de renglón |
| **2** | `Centro Logístico` | Texto | Nombre y número de tienda destino |
| **3** | `Modelo Martela` | Texto | Clave interna (ej. `MRT-AN-1042`) |
| **4** | `Código de Barras SKU` | Texto (14 dig) | GTIN-14 único impreso en bolsa |
| **5** | `Descripción` | Texto | Ficha comercial de la alhaja |
| **6** | `Kilataje` | Texto | `14K`, `10K` o `PLATA_925` |
| **7** | `Cantidad` | Entero | Cantidad de piezas individuales (`1`) |
| **8** | `Peso Bruto` | Decimal (4 dec) | Lectura física de balanza analítica |
| **9** | `Peso Neto Oro` | Decimal (4 dec) | Peso Bruto menos Circonia de catálogo |
| **10** | `Costo M.O.` | Moneda (MXN) | Costo de Hechura por gramo neto |
| **11** | `Costo Metal` | Moneda (MXN) | Liquidación con Tarifa Máxima Fix |
| **12** | `Total Martela` | Moneda (MXN) | Costo M.O. + Costo Metal |
| **13** | `Margen MLS (70%)` | Moneda (MXN) | Margen comercial pactado en contrato |
| **14** | `Costo Público con IVA` | Moneda (MXN) | `(Total Martela * 1.70) * 1.16` |
| **15** | `Oro Fino Puro` | Decimal (5 dec) | Gramos 24K para saldar cuenta maquila |
| **16** | `Factura SAE` | Texto | Folio de factura Aspel SAE vinculada |

---

## 4. Arquitectura Frontend, 3 Canales B2B y Procesos Actualizados

### A. 3 Canales de Distribución (`switchClientTab`)
1. **Canal Coppel B2B (`renderCoppelTab`)** — Organizado en **5 sub-pestañas operativas** (`switchCoppelSubTab`):
   - **Carga & 3 CEDIS (`carga`)**:
     - **Ingesta Real de Excel (`processUploadedExcelFile`)**: Lee `REPORTE-PEDIDOS-MUEBLES.xlsx` con SheetJS, detecta pedidos mezclados y permite consolidar por pedido individual o consolidado completo (`openRealExcelOrderSelectorModal` / `applyCoppelOrderFromExcel`), mapeando bodegas hacia los 3 CEDIS Metropolitanos: **Izcalli (30014)**, **Iztapalapa (30011)** e **Ixtapaluca (30015)**.
     - **Limpieza y Estado Vacío Seguro (`clearCoppelLoadedData`)**: Limpia el pedido cargado dejando la pantalla en estado limpio y deshabilita automáticamente todos los botones dependientes (`Consolidar Excel`, `Totales a Surtir`, `H.T. Completa`, `Fotos SKU`, `Layout 16 Cols`, `Remisión PDF`, `Confirmar Despacho`, `Despachar a Ruta`) hasta que exista un pedido activo.
     - **Consolidación y Reportes Operativos**:
       - `openDirtyExcelCleanerModal`: Limpieza y consolidación A–Z por orden o total.
       - `openTotalesASurtirModal` / `printTotalesASurtirFormat`: Matriz de totales por SKU/CEDIS con impresión en formato oficial **MARTELA** Tamaño Carta.
       - `exportHojaTrabajoExcel`: Descarga de H.T. completa `.xlsx`.
       - `openInitialFileWithPhotosModal`: Archivo inicial con fotografías imprimible en formato **MARTELA** Tamaño Carta.
     - **Despiece, Sellos y Despacho Real**:
       - `assignPieces`: Asignación FIFO de sub-piezas físicas (`PZ-2026-XXXX`).
       - `openEditSealModal`: Validación de folio de sello plástico inviolable y peso verificado.
       - `confirmAndDeduct`: Descuenta inventario en bóveda, cambia estatus de piezas a `APARTADO_RUTA` y vincula el lote a Ruta Logística.
       - `openRemisionPdfModal`: Remisión oficial por sucursal/pedido (con tolerancia cuando aún no hay piezas asignadas) imprimible en formato **MARTELA** Tamaño Carta.
   - **Cotizador Fix 3 Fuentes (`renderCoppelCotizadorTab`)**: Compara Fix hoy/ayer, tipo de cambio y oro fino por kilataje (`saveCoppelFixFromForm`).
   - **Facturas Serie C (`renderCoppelFacturasTab`)**: Genera/consulta adendas XML (`openAdendaXmlModal`) y paquete ZIP simulado Serie C (`downloadSerieCZipSimulation`).
   - **Portal & Ventana 5d (`renderCoppelPortalTab`)**: Seguimiento de carga en portal de proveedores Coppel y vigencia de cita (`markInvoicePortalOk`, `exportFormatosCitasCoppel`).
   - **Folios CEDI Chofer (`renderCoppelFoliosTab`)**: Captura de folio de recepción CEDI (`saveCediFolioInput`) y exportación de facturas a entregar (`exportFacturasAEntregarExcel`).
2. **Canal Montepío Luz Saviñón / MLS (`renderMontepioTab`)**:
   - Selección por centro (`MLS_CENTROS`), filtro por metal, selección de sub-piezas, cálculo de Oro Fino 24K / Margen 70%, exportación 16 columnas (`exportMlsLayout16Cols`), remisión PDF (`openMlsRemisionPdfModal`) y despacho (`confirmAndExecuteMlsDispatch`).
3. **Canal Mayoristas & Boutiques (`renderWholesaleTab`)**:
   - Carrito multi-SKU (`addWholesaleItemToCart`), margen configurable, confirmación de despacho (`confirmWholesaleOrderDispatch`) y remisión comercial PDF (`openWholesaleRemisionPdfModal`).

### B. Motor Unificado de Impresión Tamaño Carta (`ui-utils.js`)
- Todos los reportes PDF del sistema usan `MartelaUI.printMartelaDocument` y `MartelaUI.printCurrentModalAsMartela` con:
  - `@page { size: letter portrait; margin: 6mm 8mm; }` + `body { padding: 10mm 12mm; }` para garantizar márgenes reales en cualquier impresora o PDF.
  - `table-layout: auto`, encabezado oficial **MARTELA** con logo dorado y pie de 3 firmas sin encabezados duplicados.

