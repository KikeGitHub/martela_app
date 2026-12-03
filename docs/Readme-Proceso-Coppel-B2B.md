# Análisis Detallado SDOP: Robustecimiento del Proceso Coppel B2B (Sesión con Elisa Tostado)

- **Documento**: `docs/Readme-Proceso-Coppel-B2B.md`
- **Metodología**: SDOP (*Spec-Driven Oracle-Bridge Framework*) — Fase 1 (Diagnóstico de Refuerzo & Brechas *Audit-First*)
- **Fecha**: 2026-12-02
- **Módulos Involucrados**:
  - **Módulo 1**: Catálogo & Matriz CZ ([`workspace/demo/js/modules/catalog.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/catalog.js) · [`SDD-MODULO-01`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-01-CATALOGO-MATRIZ-CZ.md))
  - **Módulo 4**: Motor Financiero Fix & Liquidación ([`workspace/demo/js/modules/pricing.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/pricing.js) · [`SDD-MODULO-04`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-04-MOTOR-FIX-BIPARTITA.md))
  - **Módulo 5 (Core)**: Despiece B2B & Facturación Coppel ([`workspace/demo/js/modules/coppel.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/coppel.js) · [`SDD-MODULO-05`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-05-DESPIECE-B2B-COPPEL.md))
  - **Módulo 6**: Logística PWA Móvil & Control de Folios ([`workspace/demo/js/modules/logistics.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/logistics.js) · [`SDD-MODULO-06`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-06-LOGISTICA-PWA-PLD.md))

---

## 1. Propósito y Alcance del Análisis

La sesión operativa con **Elisa Tostado** revela la mecánica real y las restricciones críticas detrás del flujo semanal con **Coppel**. Hasta ahora, el prototipo y los documentos SDD asumían un pedido semanal limpio que se despiezaba en 26 sucursales individuales con 1 factura/remisión general y entregas directas por tienda.

Este análisis contrasta **lo que ya tenemos implementado** (y cómo los hallazgos lo validan y refuerzan) frente a **las brechas operativas reales (GAPs)** que debemos cerrar bajo el framework **SDOP** (sin duplicar tablas ni romper la arquitectura Hexagonal + Bridge ni los 12 tests E2E actuales).

---

## 2. Qué Refuerza Nuestros Métodos Actuales (Validación de Arquitectura)

Los hallazgos de Elisa confirman que varias decisiones de diseño ya tomadas en Martela son exactamente las correctas y deben mantenerse como pilares:

| Método / Regla Actual en Martela | Evidencia en Sesión con Elisa | Cómo se Refuerza |
| :--- | :--- | :--- |
| **Regla de Tarifa Máxima Fix** (`max(Fix Hoy, Fix Ayer)`) en [`pricing.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/pricing.js) | Elisa compara el costo resultante del día contra el Fix del día anterior y toma el más alto para proteger el margen. | Se valida la regla matemática y se amplía su entrada para capturar las **3 fuentes reales** (Kitco, West Metal, DOF). |
| **Facturación Bipartita (M.O. + Metal)** | En la Adenda Coppel, el precio por gramo se reporta como la suma de Mano de Obra pactada + Costo Metal del día. | Nuestro modelo `costo_mo_base` + cálculo por gramo 10K (`0.41667`) y 14K (`0.58333`) encaja directo con la Adenda. |
| **Cruce Multi-Código en Catálogo** (`sku_14`, `modelo_martela`, `modelo_proveedor`) | Coppel exige en la Adenda su **Clave Alterna Coppel** (ej. `801333`, `838601`) cruzada contra el modelo Martela (`403370182010`) y SKU EAN-14. | Refuerza nuestra tabla `proveedor_modelo_equivalencia` / `productos_sku` como única fuente de verdad (SSOT). |
| **Sellos Inviolables y Trazabilidad por Caja** | El CEDI escanea cajas/facturas y exige control estricto en ventanilla antes de liberar al chofer. | Se mantiene el flujo de sellos (`Z008340`) y se fortalece con el **Control de Folios CEDI 1-a-1** en la PWA móvil. |
| **Modo PWA Móvil Offline-First** (`logistics.js`) | El chofer (Norma / Miguel) opera en andenes y sótanos de CEDIS donde la señal celular es intermitente. | Se confirma la necesidad de la cola offline + candado de cierre en ventanilla. |

---

## 3. Diagnóstico Detallado de Brechas (AS-IS Actual vs. TO-BE Real Coppel)

### 3.1. Submódulo 5.1 — Ingesta de Archivo Multi-Semana y Regla de los 3 CEDIS Metropolitanos
- **Estado Actual (AS-IS en `coppel.js`)**:
  - La carga semanal (`handleDemoFileLoad` / `handleFileSelect`) asume un pedido único pre-agrupado por tienda (`26` sucursales en lista plana).
  - No distingue entre la **tienda destino final** (ej. Culiacán, Tijuana, Mérida) y el **CEDI receptor físico** donde realmente se entrega el camión.
- **Brecha Crítica (TO-BE)**:
  1. **Archivo Multi-Semana Desordenado**: El Excel descargado del portal de Coppel contiene pedidos de **hasta 3 semanas consecutivas mezclados**, con filas desordenadas y tiendas repetidas múltiples veces (ej. Culiacán en 5 filas distintas).
  2. **Consolidación y Ordenamiento A-Z**: El parser debe filtrar por número de pedido/semana seleccionada, agrupar modelos y cantidades por tienda, y ordenar alfabéticamente de la A a la Z (eliminando ~6 horas semanales de trabajo manual de Elisa).
  3. **Mapeo Obligatorio a 3 CEDIS Metropolitanos (CDMX / Edo. Méx.)**: Martela **NO** envía paquetería a provincia; entrega físicamente en 3 bodegas receptoras:

| CEDI Receptor Físico | Código CEDI | Tiendas / Bodegas Destino que Recibe | Garantías / Devoluciones |
| :--- | :---: | :--- | :---: |
| **CEDI Izcalli (Cuautitlán)** | `B14` / `B30014` | Laguna (`B30004`), Monterrey (`B30006`), Azcapotzalco (`B30008`), Izcalli (`B30014`), Tecámac (`B30016`), Tecámac II (`B30030`), Toluca (`B30022`), Monterrey II (`B30023`) | Configurable (`recibe_devoluciones`) |
| **CEDI Iztapalapa** | `B11` / `B30011` | Culiacán (`B30001`), León (`B30002`), Hermosillo (`B30003`), Guadalajara (`B30007`), Iztapalapa (`B30011`), Mexicali (`B30013`), Los Mochis (`B30018`), Guadalajara II (`B30020`), Tijuana (`B30025`), San Luis Potosí (`B30028`) | Configurable (`recibe_devoluciones`) |
| **CEDI Ixtapaluca** | `B15` / `B30015` | Puebla (`B30009`), Villahermosa (`B30010`), Ixtapaluca (`B30015`), Mérida (`B30017`), Veracruz (`B30019`), Texcoco (`B30024`), Chihuahua (`B30026`), Aguascalientes (`B30027`) | Configurable (`recibe_devoluciones`) |

> [!IMPORTANT]
> **Regla de Devoluciones**: Aunque la mercancía se entrega en los 3 CEDIS, las **devoluciones por garantía** solo se recogen en **uno** de ellos (bandera `recibe_devoluciones = TRUE` en `coppel_cedis_receptores`).

---

### 3.2. Submódulo 5.2 — Motor de Cotización Fix Coppel (3 Fuentes Reales + Régimen Fiscal IVA)
- **Estado Actual (AS-IS en `pricing.js` y `db-tables-facade.js`)**:
  - `tasas_metal_fix` almacena `fix_oro_hoy_usd`, `fix_oro_ayer_usd` y `tipo_cambio_usd_mxn`.
  - El layout de 16 columnas en `SDD-MOD-005` muestra una fórmula genérica con `* 1.16` (orientada a Montepío/retail con IVA).
- **Brecha Crítica (TO-BE)**:
  1. **Captura de 3 Fuentes Específicas**: Elisa consulta manualmente:
     - **Live Spot High** (Kitco)
     - **London Fix PM** (West Metal)
     - **Tipo de Cambio Interbancario** (DOF / Banxico)
     - El sistema debe registrar las 3 fuentes y aplicar automáticamente `max(Tarifa_Hoy, Tarifa_Ayer)`.
  2. **Separación Estricta de IVA por Metal**:
     - **Oro (10K / 14K)**: **IVA 0% estricto (Esquema 2)**.
     - **Plata (.925)**: **IVA 16% (Esquema 1)**.
     - *Riesgo evitado*: Aplicar 16% a facturas de Oro provoca rechazo inmediato del XML en el portal de Coppel y error fiscal en Aspel-SAE.

---

### 3.3. Submódulo 5.3 — Facturación Masiva Serie C (Hasta 23 Facturas) y Adenda Coppel
- **Estado Actual (AS-IS)**:
  - `salidas_remisiones` contempla 1 campo de texto `factura_sae` por remisión, sin desglose de lote Serie C ni estructura de Adenda Coppel ni empaquetado por CEDI.
- **Brecha Crítica (TO-BE)**:
  - Un solo pedido semanal debe generar automáticamente el lote de **hasta 23 facturas individuales** bajo **Serie C** (una por tienda/bodega destino), listas para Aspel-SAE / timbrado CFDI 4.0 con **Uso CFDI `G01` / `E01`** (Adquisición de mercancías a crédito sin enganche).
  - **Campos Obligatorios de la Adenda Coppel por Factura**:
    1. `fecha_elaboracion_pedido` (formato `YYYY-MM-DD` en observaciones).
    2. `numero_pedido_coppel` (ej. `786889`, `311901`).
    3. `total_gramos_lote` (gramaje exacto facturado).
    4. `material` (`ORO` / `PLATA`) y `quilataje` (`10`, `14` o `925`).
    5. `precio_gramo` (`Costo M.O. pactada + Costo Metal del día`).
    6. `clave_alterna_coppel` (ej. `801333`, `838601`).
    7. `valor_fix_aplicado` (tarifa USD/MXN congelada).
    8. `uso_cfdi` (`G01` / `E01`).
  - **Exportación Organizada por CEDI**: Descarga en lote (`.zip` / carpetas virtuales) agrupada en `/Izcalli/`, `/Iztapalapa/` e `/Ixtapaluca/` con XML + PDF listos para subir al portal de Coppel.

---

### 3.4. Submódulo 5.4 — Candado de Subida al Portal, Ventana de 5 Días y Hoja Digital de Folios CEDI (PWA)
- **Estado Actual (AS-IS)**:
  - En `logistics.js`, el chofer valida 1 sello de bolsa por parada y captura firma táctil + GPS. No existe checklist de subida previa al portal ni captura individual de contra-recibos por factura.
- **Brecha Crítica (TO-BE)**:
  1. **Candado Pre-Despacho (Subida al Portal Coppel)**:
     - El CEDI **rechaza el camión completo** si escanea una caja cuya factura no aparece aprobada en el portal de Coppel.
     - Se requiere un tablero de **Control de Cargas al Portal** donde cada factura pase de `PENDIENTE` a `SUBIDO_OK`, con opción de adjuntar la **captura de pantalla de respaldo** (`evidencia_pantalla_url`).
  2. **Control de Ventana de 5 Días Hábiles**:
     - Cálculo automático de `fecha_entrega_limite = fecha_programada + 5 días hábiles` (`dias_tolerancia DEFAULT 5`). Si se entrega dentro de esa ventana, se conserva la factura original sin refacturación ni penalización.
  3. **Hoja Digital de Folios CEDI en la PWA Móvil (Elimina Fuga de Cobranza)**:
     - Al llegar al CEDI (ej. Iztapalapa con 10 facturas/cajas), la PWA despliega las facturas asignadas a ese CEDI con su `serie_c_folio`, `uuid_fiscal` y tienda destino.
     - **Casilla Obligatoria 1-a-1**: `Capturar Folio de Recepción CEDI` (por teclado o escáner de código de barras del contra-recibo físico).
     - **Candado de Salida**: La PWA **bloquea el botón de finalizar entrega** si falta al menos un folio de recepción por capturar, evitando que Coppel engrape 7 comprobantes de 8 cajas y posteriormente niegue el pago de la factura faltante.

---

## 4. Auditoría de Reutilización SDOP (Audit-First)

Siguiendo la regla inmutable del [`MANUAL_SDOP.md`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/MANUAL_SDOP.md) (*prohibido duplicar catálogos o tablas existentes*), el modelo relacional se adapta y extiende así:

### 4.1. Tablas Existentes que se Reutilizan y Extienden
1. **`productos_sku` / `proveedor_modelo_equivalencia`** (Módulo 1):
   - *Extensión*: Agregar columna `clave_alterna_coppel VARCHAR(30)` (indexada) para mapear el código interno Coppel (ej. `838601`) al `modelo_martela` y `sku_14` sin crear otro catálogo de productos.
2. **`tasas_metal_fix`** (Módulo 4):
   - *Extensión*: Agregar columnas `kitco_spot_high_usd NUMERIC(10,4)`, `west_metal_fix_pm_usd NUMERIC(10,4)`, `dof_tc_mxn NUMERIC(10,4)` y `fuente_ganadora VARCHAR(30)` manteniendo `fix_aplicado_usd`.
3. **`clientes_centros_logisticos`** (Módulo 5):
   - *Extensión*: Agregar FK `id_cedi_receptor INT REFERENCES coppel_cedis_receptores(id_cedi)` y `cliente_sae_numero VARCHAR(20)` para vincular cada una de las 26+ bodegas/tiendas a su CEDI metropolitano receptor.
4. **`salidas_remisiones` & `pld_evidencias_entrega`** (Módulos 5 y 6):
   - *Reutilización*: Siguen gobernando el despacho físico, sellos de bolsa, GPS y firma táctil del chofer, enlazándose con el nuevo lote de facturas Serie C.

### 4.2. Tablas Nuevas Estrictamente Necesarias
1. **`coppel_cedis_receptores`**:
   - Catálogo maestro de los 3 CEDIS metropolitanos (`IZCALLI`, `IZTAPALAPA`, `IXTAPALUCA`), dirección física y bandera `recibe_devoluciones BOOLEAN`.
2. **`coppel_pedidos_maestro`**:
   - Cabecera del pedido semanal extraído del Excel sucio (`numero_pedido`, `semana_origen`, `fecha_elaboracion`, `fecha_entrega_limite`, `dias_tolerancia DEFAULT 5`, `estatus`).
3. **`coppel_facturas_lote`**:
   - Las hasta 23 facturas Serie C por pedido (`id_pedido FK`, `id_tienda FK`, `serie_c_folio`, `uuid_fiscal`, `iva_porcentaje` [`0.00` Oro / `16.00` Plata], `uso_cfdi`, `peso_gramos`, `importe_total`, `adenda_json JSONB`, `estatus_portal` [`PENDIENTE`/`SUBIDO_OK`], `evidencia_pantalla_url`, `folio_comprobante_cedi`).

---

## 5. Alineación con el Stack del Proyecto (Arquitectura SDOP)

En el repositorio actual conviven dos capas bajo el patrón Bridge ([`ADR-0001`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0001-sdop-hexagonal-bridge-architecture.md)):
1. **Prototipo Interactivo (Fase 0)**: HTML + Tailwind + Vanilla JS en [`workspace/demo/`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/) (publicado en GitHub Pages y validado por [`run-oracle-playwright.mjs`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/frontend/e2e/run-oracle-playwright.mjs)).
2. **Arquitectura Objetivo (Fase 3)**: Angular + Spring Boot + PostgreSQL en [`workspace/frontend/`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/frontend/) y [`workspace/backend/`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/backend/).

Para cumplir la metodología SDOP sin saltarse fases:
- Primero se actualiza el **SDD** (Fase 2) y el **Prototipo Demo** (Fase 0) con los 5 tabs del *Coppel Command Center* + el candado de folios en la PWA de Logística, validado por el usuario funcional (**Elisa Tostado** / **David Morales**) y el Oráculo Playwright.
- Después se materializan las migraciones **PostgreSQL (Flyway)**, servicios **Spring Boot** (`CoppelParserService`, `CoppelBillingService`, `CoppelDeliveryService`) y adaptadores **Angular** (`CoppelHttpAdapter`) en Fase 3.

---

## 6. Plan de Trabajo SDOP para Robustecer el Proceso Coppel B2B

| Fase SDOP | Entregable Principal | Alcance Técnico | Criterio de Salida / Gate |
| :--- | :--- | :--- | :--- |
| **Fase 1 (Actual)** | `docs/Readme-Proceso-Coppel-B2B.md` | Diagnóstico completo AS-IS vs. TO-BE, auditoría de tablas y mapeo de 3 CEDIS. | Aprobación del análisis de brechas. |
| **Fase 2 (SDD)** | Actualización de [`SDD-MODULO-05`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-05-DESPIECE-B2B-COPPEL.md) y [`SDD-MODULO-06`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/sdd/SDD-MODULO-06-LOGISTICA-PWA-PLD.md) + `db-tables-facade.js` | DDL PostgreSQL (`coppel_cedis_receptores`, `coppel_pedidos_maestro`, `coppel_facturas_lote`), contratos REST y reglas de Adenda/IVA 0%. | **Control Humano #1**: Firma de SDD antes de codificar backend. |
| **Fase 0 / Demo** | Robustecer [`coppel.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/coppel.js), [`pricing.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/pricing.js) y [`logistics.js`](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/logistics.js) | 1. Parser Excel sucio (selector de semana + agrupación A-Z por los 3 CEDIS).<br>2. Cotizador 3 fuentes (Kitco + West Metal + DOF) + IVA 0% Oro.<br>3. Generador de hasta 23 facturas Serie C + vista previa Adenda Coppel + descarga por carpeta CEDI.<br>4. Checklist de subida al portal (`SUBIDO_OK` + captura) + ventana 5 días.<br>5. Hoja Digital de Folios CEDI con candado de salida en PWA de chofer. | Validación visual con Elisa + **100% PASS en Oráculo Playwright**. |
| **Fase 3 (Fullstack)** | Migración Flyway + Spring Boot + Angular `HttpAdapter` | `CoppelParserService`, `CoppelBillingService`, `CoppelDeliveryService` y generación real de XML/PDF/ZIP Serie C. | Paridad funcional 1:1 con la demo. |
| **Fase 4 (Oráculo)** | Reporte E2E Playwright (`e2e-report-demo-sdop.md`) | Pruebas automatizadas de flujo completo: Excel sucio → 3 CEDIS → Fix 3 fuentes → 23 Facturas Serie C → Portal OK → Folios CEDI en PWA. | **Control Humano #2**: 0 errores en consola y firma de lanzamiento. |

---

## 7. Beneficios Cuantificables del Robustecimiento

1. **Ahorro operativo de +6 horas semanales**: Eliminación total del ordenamiento A-Z y copiado manual de filas repetidas en Excel.
2. **Cero rechazos en portal y cero multas en andén**: Validación automática de la Adenda Coppel, IVA 0% en Oro y candado visual de estatus `SUBIDO_OK` antes de despachar el camión.
3. **Blindaje de cobranza (cero facturas perdidas)**: La PWA obliga al chofer a capturar cada `folio_comprobante_cedi` entregado en ventanilla antes de poder cerrar la entrega del CEDI.

---

## 8. Auditoría Estratégica de los 7 Libros Reales de Excel (Carpeta `789030 Coppel`)

Al inspeccionar directamente las hojas, columnas y fórmulas reales de los 7 archivos operativos de Martela, se clasifica cada libro según su rol en el sistema (**Entrada**, **Motor Interno con Fórmulas**, o **Salida Oficial**):

### 8.1. Clasificación de los 7 Archivos

| Archivo Real | Rol en el Sistema | Hoja(s) Clave | Acción en la Plataforma |
| :--- | :--- | :--- | :--- |
| `REPORTE-PEDIDOS-MUEBLES-23833 789030.xlsx` | **1. ENTRADA ÚNICA (Carga)** | `789030` | Se carga al sistema (Drag & Drop). Contiene 3 semanas/pedidos mezclados (`789745`, `789030`, `788436`) en 11 columnas exactas. |
| `Cotización Coppel -2026.xlsx` | **2. MOTOR INTERNO (Fórmulas)** | `Hoja1` | **Se reemplaza con UI + cálculo automático**. Aplica `=D4*32.15`, `=G4*D6/1000`, `10K = *0.438` (5% merma) y `14K = *0.616` (5.6% merma). |
| `H.T. Pedido 789030 - Martela 2026.xlsx` | **2. MOTOR INTERNO + SALIDA ALMACÉN** | `Izcalli `, `Ixtapaluca `, `Iztapalapa `, ` PEDIDO N° 789030`, `SURTIDO *`, `TOTALES A SURTIR` | **Se reemplaza la captura manual**. El sistema calcula `H=F+G`, `K=H*J`, `L=K/I`, `M=J/I`, `O=N*I` y genera las matrices `SURTIDO` y `TOTALES A SURTIR` para Almacén. |
| `FORMATO DE CITAS Izcalli.xlsx` | **3. SALIDA OFICIAL (Portal Citas)** | `BASE PARA PROVEEDOR` | **El sistema lo genera en 1 clic** para `CEDIS 30014 (CTLZ)`, con `N° PROVEEDOR = 23833`, `MARTELA` y códigos de destino (`GPLC`, `MTRY`, `AZCP`, `TCMC`, `TOLC`). |
| `FORMATO DE CITAS Iztapalapa.xlsx` | **3. SALIDA OFICIAL (Portal Citas)** | `BASE PARA PROVEEDOR` | **El sistema lo genera en 1 clic** para `CEDIS 30011 (IZTP)` y sus destinos (`CLCN`, `LEON`, `HLLO`, `LMCH`, `GDLJII`, etc.). |
| `FORMATO DE CITAS Ixtapaluca.xlsx` | **3. SALIDA OFICIAL (Portal Citas)** | `BASE PARA PROVEEDOR` | **El sistema lo genera en 1 clic** para `CEDIS 30015 (IXTP)` y sus destinos (`VLLH`, `MRDA`, `VRCZ`, `CHUA`, etc.). |
| `Facturas a entregar pedido 76.xlsx` | **3. SALIDA + PWA CHOFER** | `Izt e Ixt`, `Izcalli` | **Se digitaliza en `5.5` + PWA (`logistics.js`)** y se habilita exportación con las 6 columnas exactas (`FOLIO FISCAL`, `DESTINO`, `FECHA FACTURA`, `SERIE`, `PEDIDO`, `FOLIO INTERNO`). |

### 8.2. Hallazgos Críticos de Fórmulas y Brechas Detectadas vs. Demo Actual

1. **Factores de Merma Coppel en Cotización (`Cotización Coppel -2026.xlsx`)**:
   - En la demo actual (`coppel.js` submódulo `5.2`), calculamos `Oro 10K` con `0.41667` y `Oro 14K` con `0.58333` (ley pura sin merma).
   - El libro real aplica **`0.438`** para 10K (`10/24 × 1.05`) y **`0.616`** para 14K (`14/24 × 1.056`), además de la conversión `× 32.15 / 1000` (equivalente a `/ 31.1035`).
   - *Acción estratégica*: Integrar los factores con merma Coppel (`0.438` y `0.616`) en el Cotizador `5.2` para que el precio por gramo coincida al centavo con el Excel de Elisa.
2. **Control de Peso Promedio y Ajuste de Centavos (`H.T. Pedido 789030 - Martela 2026.xlsx`)**:
   - La Hoja de Trabajo calcula `Precio por Pieza = (Total Precio/g × Total Gramos) / Piezas`, ajusta a `Peso Promedio = Total Gramos / Piezas`, y calcula `Importe a Facturar = Precio por Pieza × Piezas`.
   - También vincula cada bodega con su **`Cliente N°` de Aspel-SAE** (ej. Laguna = `Cliente N° 8`, Monterrey = `9`, México = `11`, Izcalli = `16`, Tecámac = `18`, Tecámac II = `23`).
   - *Acción estratégica*: Incorporar el número de `Cliente SAE` por bodega y la matriz `SURTIDO` + `TOTALES A SURTIR` para que Almacén no tenga que llenar la H.T. a mano.
3. **Generación Automática de los 3 Archivos `FORMATO DE CITAS *.xlsx`**:
   - La demo actual aún no exporta la plantilla `BASE PARA PROVEEDOR` (con filas 1–3 de cabecera institucional y los descriptivos de 4 letras `CTLZ`, `IZTP`, `IXTP`, `CLCN`, `GPLC`, etc.).
   - *Acción estratégica*: Añadir el botón **`📅 Generar 3 Formatos de Citas (.xlsx)`** en `5.3` o `5.4` para descargar `FORMATO DE CITAS Izcalli.xlsx`, `Iztapalapa.xlsx` e `Ixtapaluca.xlsx` idénticos al portal de Coppel.
4. **Exportación Espejo de `Facturas a entregar` (`Izt e Ixt` + `Izcalli`)**:
   - Complementar `5.5 Folios CEDI Chofer` con exportación exacta a las 6 columnas (`FOLIO FISCAL`, `DESTINO`, `FECHA FACTURA`, `SERIE`, `PEDIDO`, `FOLIO INTERNO`) separadas en pestañas `Izt e Ixt` e `Izcalli`.

