# SDD — Módulo 6: Módulo Logístico PWA, Firma Táctil y Expediente PLD

- **ID Documento**: SDD-MOD-006
- **Módulo**: Aplicación Móvil PWA para Custodio/Chofer, Georreferenciación GPS, Sellos y Expediente Antilavado (PLD)
- **Versión**: 3.0 (Configurador Inteligente de Ruta por Localidad, Drag & Drop + Vista Repartidor PWA)
- **Estado**: Aprobado y Verificado E2E
- **ADR Relacionado**: [ADR-0001](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0001-sdop-hexagonal-bridge-architecture.md), [ADR-0002](file:///c:/Users/kike2/OneDrive/Escritorio/FullStack%20Pojects/Martela/martela-app/workspace/docs/adr/ADR-0002-modal-first-crud-ux-cognitive-load-reduction.md)

---

## 1. Plan de Reutilización (Audit-First)
- **Entidades Existentes**: Extiende `RutaEntrega.java` y `ExpedientePLD.java`.
- **Puertos Frontend**: `src/app/modules/logistics/ports/logistics.repository.ts`.
- **Adaptadores**: `LogisticsLocalStorageAdapter` y `LogisticsHttpAdapter`.
- **Controlador Spring Boot**: `com.martela.logistics.infrastructure.rest.LogisticaPldController`.

---

## 2. Migración SQL DDL (Flyway / PostgreSQL)

```sql
-- 1. Rutas de Custodia y Entrega de Metales
CREATE TABLE IF NOT EXISTS rutas_logistica (
    id_ruta SERIAL PRIMARY KEY,
    codigo_ruta VARCHAR(50) UNIQUE NOT NULL,
    chofer_custodio VARCHAR(80) NOT NULL DEFAULT 'Miguel Torres',
    vehiculo VARCHAR(80) NOT NULL,
    placas VARCHAR(20) NOT NULL,
    estatus VARCHAR(30) NOT NULL DEFAULT 'EN_RUTA'
        CHECK (estatus IN ('PROGRAMADA', 'EN_RUTA', 'FINALIZADA', 'INCIDENCIA')),
    fecha_salida TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Evidencias Forenses de Entrega y Expediente PLD (UIF / SAT)
CREATE TABLE IF NOT EXISTS pld_evidencias_entrega (
    id_evidencia SERIAL PRIMARY KEY,
    folio_expediente VARCHAR(50) UNIQUE NOT NULL,
    id_ruta INT REFERENCES rutas_logistica(id_ruta),
    id_remision INT REFERENCES salidas_remisiones(id_remision),
    parada_id VARCHAR(50) NOT NULL,
    sello_seguridad_recibido VARCHAR(50) NOT NULL,
    receptor_nombre VARCHAR(120) NOT NULL,
    latitud NUMERIC(10,7) NOT NULL,
    longitud NUMERIC(10,7) NOT NULL,
    geo_precision_m NUMERIC(5,2) DEFAULT 4.50,
    firma_digital_base64 TEXT NOT NULL,
    hash_forense_sha256 VARCHAR(64) NOT NULL,
    sincronizado_offline BOOLEAN DEFAULT FALSE,
    fecha_entrega TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_pld_folio ON pld_evidencias_entrega(folio_expediente);
```

---

## 3. Contratos REST y DTOs (Spring Boot)

### POST `/api/v1/logistica/rutas/{routeId}/paradas/{paradaId}/confirmar-entrega`
- **Request Body** (`ConfirmarEntregaPldRequest`):
```json
{
  "sello_verificado": "Z008341",
  "receptor_nombre": "Lic. Roberto Garza (Jefe de Bóveda)",
  "latitud": 19.3512800,
  "longitud": -99.1764300,
  "firma_canvas_data": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
  "evidencia_sello_url": "acuse-sellado-mostrador-verificado.jpg"
}
```
- **Procesamiento de Seguridad Antilavado**:
  1. Valida que el sello coincida exactamente con la remisión despachada de bóveda central.
  2. Genera el hash criptográfico SHA-256 inmutable de la firma + coordenadas + timestamp.
  3. Marca la remisión como `ENTREGADA`.

---

## 4. Arquitectura Frontend: Configurador Inteligente y Vista Repartidor PWA
El módulo se divide en 2 vistas operativas (`switchLogisticsTab`):

1. **Configurar Ruta Inteligente (`renderRoutePlannerView`)**:
   - **Selección de Origen (`setRouteOrigin`)**: Permite elegir el punto de salida (`BOVEDA_CDMX`, `CEDIS_IZCALLI`, `CEDIS_IZTAPALAPA`, `CEDIS_IXTAPALUCA`).
   - **Trazado Geográfico Inteligente (`traceSmartRouteByLocality`)**: Calcula la ruta óptima mediante algoritmo de **Vecino Más Cercano** usando distancia Haversine (`haversineKm`) sobre coordenadas GPS reales de cada localidad, mostrando distancia por tramo (km), tiempo estimado (min) y resumen visual del itinerario.
   - **Optimización por Ventana Horaria (`optimizeByOpeningHours`)**: Ordena paradas por horario de apertura de sucursal.
   - **Edición Manual por Administrador**: Cada tarjeta de parada pendiente soporta **Drag & Drop** (`onStopDragStart`, `onStopDragOver`, `onStopDrop`) y botones destacados `▲ Subir` / `▼ Bajar` (`moveStopUp`, `moveStopDown`).

2. **Vista Repartidor / Entrega PWA (`render`)**:
   - **Simulador Offline-First (`toggleOfflineMode`, `syncOffline`)** y modo **Vista Móvil (`togglePhoneFrame`)**: Almacena entregas en `localStorage`/`IndexedDB` sin cobertura celular y sincroniza al recuperar red.
   - **Geolocalización GPS (`captureBrowserGPS`)** y **Canvas Táctil de Firma Digital**: Trazado suave con `pointerdown` / `pointermove` y validación de firma no vacía (`isCanvasSigned`).
   - **Certificación de Entrega PLD (`abrirModalEntregaPld`, `confirmarEntregaPld`)**: Valida folio de sello plástico, captura nombre de receptor, firma y genera hash SHA-256.
   - **Expediente Digital Inmutable (`openPldDossierModal`)**: Muestra sello UIF, coordenadas satelitales, firma estampada y hash SHA-256 con impresión oficial **MARTELA** en hoja **Tamaño Carta** (`printCurrentModalAsMartela`).

