# SDD — Módulo 0: Compras Internacionales, Ciclo OC, Candado Packing List (±5%) y Cierre de Fix

- **ID Documento**: SDD-MOD-000
- **Módulo**: Abastecimiento Internacional (China / Hong Kong / Italia / Turquía), Auditoría de Packing List, Cierre de Metal Fix, Rastreo Aduanal y Estados de Cuenta
- **Versión**: 2.1 (Ciclo Completo de 7 Fases y Suite Demo de 8 OCs)
- **Estado**: Aprobado y Verificado E2E
- **ADR Relacionado**: [ADR-0001](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0001-sdop-hexagonal-bridge-architecture.md), [ADR-0002](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0002-modal-first-crud-ux-cognitive-load-reduction.md)

---

## 1. Plan de Reutilización (Audit-First)
- **Entidades Existentes**: `OrdenCompra.java`, `OrdenCompraLinea.java`, `LogisticaImportacion.java`, `ProveedorEstadoCuenta.java`.
- **Puertos Frontend**: `src/app/modules/purchases/ports/purchases.repository.ts`.
- **Adaptadores**: `PurchasesLocalStorageAdapter` (Demo/Fase 0) y `PurchasesHttpAdapter` (Fase 3).
- **Controlador Spring Boot**: `com.martela.purchases.infrastructure.rest.ComprasInternacionalesController`.
- **Implementación Demo**: [purchases.js](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/demo/js/modules/purchases.js).

---

## 2. Migración SQL DDL (Flyway / PostgreSQL)
Tablas aisladas en `db-tables-facade.js` y migración `V2__martela_6_modulos_core.sql`:

```sql
-- 1. Órdenes de Compra Internacionales (OC)
CREATE TABLE IF NOT EXISTS ordenes_compra (
    id_oc SERIAL PRIMARY KEY,
    folio_oc VARCHAR(40) UNIQUE NOT NULL,
    id_proveedor INT NOT NULL REFERENCES proveedores(id),
    moneda VARCHAR(5) NOT NULL DEFAULT 'USD',
    kilataje_objetivo VARCHAR(20) NOT NULL,
    peso_oro_teorico_total_g NUMERIC(10,4) NOT NULL,
    peso_oro_real_packing_g NUMERIC(10,4),
    varianza_packing_pct NUMERIC(6,2),
    costo_mo_total_estimado NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    fix_cierre_usd_oz NUMERIC(10,2),
    tipo_cambio_cierre NUMERIC(8,4),
    estatus VARCHAR(40) NOT NULL DEFAULT 'BORRADOR'
        CHECK (estatus IN ('BORRADOR', 'ENVIADA_PROVEEDOR', 'PACKING_AUDITADO', 'PACKING_BLOQUEADO', 'FIX_CERRADO', 'EN_TRANSITO', 'RECIBIDA_ADUANA', 'CERRADA')),
    fecha_emision TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Líneas de Producto por Orden de Compra
CREATE TABLE IF NOT EXISTS orden_compra_lineas (
    id_linea SERIAL PRIMARY KEY,
    id_oc INT NOT NULL REFERENCES ordenes_compra(id_oc) ON DELETE CASCADE,
    sku VARCHAR(30) NOT NULL REFERENCES productos_sku(sku),
    cantidad_solicitada INT NOT NULL CHECK (cantidad_solicitada > 0),
    peso_unitario_teorico_g NUMERIC(8,4) NOT NULL,
    peso_real_packing_g NUMERIC(10,4),
    costo_mo_unitario_usd NUMERIC(10,2) NOT NULL
);

-- 3. Logística Aduanal y Tracking de Vuelo (Eduardo - Aduanas)
CREATE TABLE IF NOT EXISTS compras_logistica_importacion (
    id_logistica SERIAL PRIMARY KEY,
    id_oc INT UNIQUE NOT NULL REFERENCES ordenes_compra(id_oc) ON DELETE CASCADE,
    agente_aduanal VARCHAR(120),
    guia_aerea_awb VARCHAR(80),
    pedimento_numero VARCHAR(60),
    fecha_estimada_arribo DATE,
    notificado_recepcion BOOLEAN DEFAULT FALSE
);

-- 4. Estado de Cuenta y Ledger Financiero por Proveedor
CREATE TABLE IF NOT EXISTS proveedor_estado_cuenta (
    id_movimiento SERIAL PRIMARY KEY,
    id_proveedor INT NOT NULL REFERENCES proveedores(id),
    tipo_movimiento VARCHAR(30) NOT NULL CHECK (tipo_movimiento IN ('CARGO_OC', 'ABONO_PAGO', 'NOTA_CREDITO')),
    referencia_documento VARCHAR(60) NOT NULL,
    monto_usd NUMERIC(12,2) NOT NULL,
    saldo_resultante_usd NUMERIC(12,2) NOT NULL,
    fecha_movimiento TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. Flujo Operativo y Reglas de Negocio (7 Fases)
1. **Emisión de OC (`openNewOcModal` / `handleSaveNewOc`)**: Captura proveedor internacional, líneas de SKU, peso teórico esperado y costo de M.O. pactado en USD.
2. **Auditoría de Packing List con Candado Estricto ±5% (`renderTabPacking`)**:
   - Compara el peso real reportado por el proveedor contra el peso teórico de la OC.
   - Si $|\Delta\%| > 5.0\%$, **bloquea** la aprobación del Packing List (`PACKING_BLOQUEADO`) hasta ajuste o autorización.
   - Si $|\Delta\%| \le 5.0\%$, habilita `approvePackingList(ocId)` y avanza a cierre de metal.
   - Incluye simulador rápido (`simulatePackingTolerance`) para pruebas de bloqueo (`+7.8%`) y aprobación (`+1.2%`).
3. **Cierre de Fix y Liquidación (`renderTabFix`, `recalcFixLiquidation`, `submitCloseFix`)**: Fija la onza troy (USD/oz) y el tipo de cambio para determinar el pasivo en metal + M.O.
4. **Rastreo Aduanal y Despacho (`renderTabTransit`, `saveLogistics`, `notifyArrival`)**: Registra guía aérea (AWB), pedimento, agente aduanal y notifica llegada al **Módulo 2 (Recepción & Calidad)**.
5. **Estados de Cuenta por Proveedor (`renderTabStatements`)**: Controla cargos de OC, abonos (`openPaymentModal`) y notas de crédito (`openCreditNoteModal`).
6. **Exportación y Suite Demo**: Exporta órdenes a Excel (`exportPurchasesExcel`) y permite restaurar la suite de 8 OCs de prueba (`reloadDemoSuite`).

---

## 4. Arquitectura Frontend & Modal-First
- **Pipeline Visual de 7 Fases (`renderLifecycleStepper`)**: Muestra en tiempo real la fase documental de la OC seleccionada.
- **5 Sub-pestañas Operativas (`switchTab`)**: `Órdenes de Compra`, `Auditoría Packing (±5%)`, `Cierre de Fix`, `Tránsito & Aduanas` y `Estados de Cuenta`.
- **Menú Limpio**: Acceso directo sin numeración ruidosa en el sidebar.

---

## 5. Plan de Validación Oráculo (Playwright)
- Verificación del pipeline visual de 7 fases.
- Validación del candado ±5%: bloqueo al superar `+5%` (`+7.8%`) y aprobación dentro de rango (`+1.2%`).
- Validación de cierre Fix, tracking aduanal y registro de movimientos en estado de cuenta con `0` errores en consola.
