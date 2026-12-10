# Manual de Usuario Operativo — Plataforma MARTELA Joyería Fina

> **Acceso a la aplicación**
> - **En línea (GitHub Pages):** `https://kikegithub.github.io/martela_app/`
> - **Local (en oficina/demo):** `http://localhost:8090/index.html`
> - **Contraseña para todos los perfiles:** `martela123`

---

## 1. Mapa de Relación entre Perfiles (Cómo se conectan)

```mermaid
flowchart LR
    ADM["Administrador<br>Usuario: admin<br>Catálogo, Productos y Config."] --> KAR["1. Karina Cruz<br>Usuario: compras<br>Orden de Compra y Aduana"]
    KAR -->|"Notificar Llegada"| DAV["2. David Morales<br>Usuario: recepcion<br>Valija, Video y Calidad"]
    DAV -->|"Piezas Aprobadas"| ELI["3. Elisa Ramírez<br>Usuario: boveda<br>Báscula, Bóveda y Coppel"]
    DAV -.->|"Mermas / Defectos<br>(Nota de Crédito)"| KAR
    ELI -->|"Confirmar Despacho<br>a Ruta Logística"| LOG["Ruta Inteligente / Entrega PLD<br>Usuario: admin / chofer"]
```

---

## 2. Perfil Administrador (`admin`) — Catálogos, Productos y Configuraciones

- **Usuario:** `admin` · **Contraseña:** `martela123` *(o clic directo en **Carlos Mendoza — Dirección General**)*
- **Módulos disponibles:** Todos los módulos del sistema.

### Paso 1: Alta y Edición de Productos y Circonias (Catálogo)
1. En el menú izquierdo haz clic en **Catálogo** (`Joyas y Circonias`).
2. Para buscar un producto existente, escribe en el buscador por **Modelo Martela**, **Modelo Proveedor** o **SKU (14 dígitos)**.
3. Para dar de alta un producto nuevo, presiona **`＋ Registrar Nuevo Modelo`** (o **`✏️ Editar`** en una fila):
   - Captura o genera el **SKU 14 dígitos** (`🎲 Generar 14 Dígitos`).
   - Selecciona el **Fabricante Internacional**, captura su **Modelo Proveedor**, **Modelo Martela**, **Descripción**, **Metal/Kilataje** (`10K`, `14K`, `18K`, `PLATA_925`), **Tipo de Alhaja** y **Costo M.O. Base**.
   - Define el **Peso de Piedra Circonia (CZ)** usando los botones rápidos (`0.0000g`, `0.1800g`, `0.3600g`, etc.) para que la báscula lo descuente automáticamente al pesar.
   - Presiona **`Guardar en Catálogo`**.
4. **Directorio de Proveedores:** Cambia a la pestaña **Proveedores** para consultar los fabricantes por país (China, Italia, Turquía, México) y filtrar sus productos con un clic.
5. **Carga Masiva CZ / Excel:** Usa **`Importar Matriz CZ`** para actualizar pesos de piedra en lote o **`Exportar Excel`** para descargar el catálogo.

### Paso 2: Configuraciones Financieras (Cotización FIX y Maquila)
1. En el menú izquierdo entra a **Cotización FIX** (`Precios y Metal`).
2. Presiona **`Editar Tasas Fix`** para actualizar:
   - **FIX Oro Hoy (USD/oz)** y **FIX Oro Ayer (USD/oz)** *(el sistema aplica automáticamente la tarifa máxima entre ambos para proteger el margen)*.
   - **FIX Plata (USD/oz)** y **Tipo de Cambio (USD/MXN)**.
3. Presiona **`Gestionar Cuenta Maquila`** para registrar depósitos o ajustes de **Oro Fino 24K**.

### Paso 3: Configuración de Ruta Logística Inteligente
1. En el menú izquierdo entra a **Entrega PLD** (`Custodia y Firmas`) y abre la pestaña **`Configurar Ruta Inteligente`**.
2. Selecciona el **Punto de Salida** (Bóveda CDMX o CEDIS) y presiona **`🧠 Trazar Ruta Inteligente (GPS)`** para ordenar las paradas por cercanía geográfica.
3. Si necesitas ajustar el orden manualmente, **arrastra y suelta** las tarjetas de las sucursales o usa los botones **`▲ Subir`** / **`▼ Bajar`**.

---

## 3. Karina Cruz (`compras`) — Compras Internacionales y Abastecimiento

- **Usuario:** `compras` · **Contraseña:** `martela123` *(o clic directo en **Karina Cruz**)*
- **Qué recibe:** El **Catálogo Maestro** configurado por `admin`.
- **Qué entrega:** La valija importada con sus partidas listas para que **David Morales** las inspeccione en **Recepción**.

### Paso a paso operativo de Karina
1. **Crear Orden de Compra (`1. Órdenes OC`):**
   - Presiona **`➕ Nueva Orden de Compra (OC)`**.
   - Elige el **Fabricante Internacional** y la **Fecha Promesa de Entrega**.
   - En el buscador **`🔍 Buscar producto del fabricante...`**, busca el modelo o SKU y haz clic en **`＋ Agregar`** *(o usa **`＋ Partida Manual`** si es un modelo nuevo)*.
   - Ajusta **Cantidad**, **Peso Teórico (g)** y **M.O. ($ USD)**, agrega tus **Notas / Colección** abajo y presiona **`Emitir Orden de Compra (OC)`**.
   - La orden nace en estatus **`BORRADOR`**.
2. **Auditar Packing List con Candado ±5% (`2. Auditoría Packing`):**
   - Haz clic en **`Packing`** en la fila de tu orden (o ve a la pestaña **2. Auditoría Packing**).
   - Captura el **Peso Real (g)** reportado por el proveedor en su Packing List.
   - Si la diferencia vs. el peso teórico está dentro de **`±5%`**, presiona **`Aprobar Packing List`**. El estatus cambia a **`PACKING_AUDITADO`**. *(Si excede ±5%, el sistema bloquea el avance).*
3. **Congelar Precio del Metal (`3. Cierre Fix`):**
   - Ve a **`3. Cierre Fix`**, confirma el **Precio Fix (USD/oz)** y **Tipo de Cambio**, y presiona **`Cerrar Fix y Liquidar OC`**.
   - El estatus cambia a **`FIX_CERRADO`** y se carga automáticamente el adeudo al **Estado de Cuenta** del fabricante.
4. **Rastreo Aduanal y Envío a David (`4. Tracking Aduanal`):**
   - Captura **Agente Aduanal**, **Guía Aérea (AWB)** y **Pedimento**, y presiona **`Guardar Tracking y Marcar En Tránsito`** (`EN_TRANSITO`).
   - Cuando el paquete llega físicamente a México, presiona **`Notificar Llegada a Recepción`**.
   - **Conexión con David:** La orden cambia a **`ENTREGADO_BOVEDA`** y aparece de inmediato en el módulo de **David Morales** con todas sus partidas cargadas.
5. **Control de Pagos y Notas de Crédito (`5. Estado de Cuenta`):**
   - Registra anticipos/pagos con **`Registrar Anticipo / Pago`**.
   - Si **David Morales** reporta piezas defectuosas enviadas a fundición, registra aquí el descuento con **`Nota de Crédito (Calidad)`**.

---

## 4. David Morales (`recepcion`) — Recepción, Video-Evidencia y Calidad

- **Usuario:** `recepcion` · **Contraseña:** `martela123` *(o clic directo en **David Morales**)*
- **Qué recibe:** Las valijas enviadas por **Karina Cruz** desde **Tracking Aduanal** (o nuevas guías registradas directo en almacén).
- **Qué entrega:**
  - Piezas **Aprobadas** listas para que **Elisa Ramírez** las pese en **Bóveda**.
  - Piezas en **Reparación / Merma** (imprimibles en Bitácora PDF) para ajuste con **Karina Cruz**.

### Paso a paso operativo de David
1. **Ubicar la Valija Recibida:**
   - Entra a **Recepción** (`Paquetería y Calidad`) y selecciona arriba la recepción con estatus **`EN_REVISION`** (por ejemplo, la que acaba de llegar de Karina con su folio de OC).
   - *(Si llega una valija nueva sin OC previa, usa la pestaña **`Paso 1: Registro de Valija`** para capturar guía FedEx/Cometra, bultos y peso bruto).*
2. **Revisar Video-Evidencia:**
   - Haz clic en **`🎥 Ver Video-Evidencia`** para respaldar la apertura de la caja ante cualquier faltante o daño de paquetería.
3. **Clasificar Piezas en la Mesa de Calidad (`Paso 2: Mesa de Calidad`):**
   - Por cada modelo de la tabla, usa los botones del semáforo conforme revisas las piezas físicas:
     - **`+1 Aprobado` (Verde):** Pieza perfecta ➔ pasa lista para **Elisa (Bóveda/Báscula)**.
     - **`+1 Reparación` (Amarillo):** Requiere ajuste menor en taller interno.
     - **`+1 Merma` (Rojo):** Pieza defectuosa/porosa ➔ va a charola de fundición *(avisa a Karina para Nota de Crédito)*.
4. **Imprimir Bitácora de Taller (si hubo reparaciones/mermas):**
   - Haz clic en las tarjetas de **Reparación** o **Merma** para abrir el desglose y presiona **`Imprimir`** para generar la bitácora oficial **MARTELA** en hoja **Tamaño Carta**.
5. **Cerrar Conciliación:**
   - Presiona **`Finalizar Conciliación y Sellar Acta`**. La recepción queda sellada (`CONCILIADO` o `CON_DISCREPANCIA`) y las piezas aprobadas quedan listas para báscula.

---

## 5. Elisa Ramírez (`boveda`) — Bóveda, Báscula Digital y Despiece Coppel B2B

- **Usuario:** `boveda` · **Contraseña:** `martela123` *(o clic directo en **Elisa Ramírez**)*
- **Qué recibe:** Las piezas **Aprobadas** por **David Morales** en Recepción.
- **Qué entrega:** Piezas pesadas, etiquetadas, empacadas por tienda/CEDIS con sello plástico, remisión PDF y despachadas a **Ruta Logística**.

### Parte A: Pesaje en Báscula y Gavetas (`Bóveda`)
1. Entra al módulo **Bóveda** (`Báscula y Gavetas`) y haz clic en **`⚖️ Pesar Nueva Pieza`**.
2. Selecciona el **SKU / Modelo**, la **Gaveta física** (ej. `BOVEDA-R1-N2-G05`) y captura el **Peso Bruto (`0.0000 g`)** de la balanza.
3. Verifica que el sistema descuenta automáticamente el **peso de circonia (CZ)** del catálogo y calcula el **Peso Neto** y **Oro Fino**.
4. Presiona **`Grabar y Generar Etiqueta`** (o tecla `Enter`). El sistema asigna un serial único (`PZ-2026-XXXX`).
5. Desde la etiqueta puedes imprimir la **Etiqueta Térmica** o generar **Marbetes QR de Gavetas** en formato oficial **MARTELA** tamaño Carta.

### Parte B: Despiece B2B Coppel (`Despiece B2B`)
1. Entra a **Despiece B2B** (`Coppel y Mayoristas`), pestaña **`Canal Coppel B2B` ➔ `Carga & 3 CEDIS`**.
2. **Limpiar y Cargar Excel:**
   - Si había un pedido anterior, presiona **`Limpiar Datos`** para dejar la pantalla limpia.
   - Haz clic en **`Seleccionar Archivo (.xlsx)`** y carga tu archivo real del portal Coppel (`REPORTE-PEDIDOS-MUEBLES.xlsx`).
   - Elige si deseas procesar un **pedido específico** o **todos los pedidos**, y consolida automáticamente A–Z hacia los 3 CEDIS (**Izcalli 30014**, **Iztapalapa 30011**, **Ixtapaluca 30015**).
3. **Reportes y Surtido:**
   - **`Totales a Surtir (Almacén)`**: Consulta e imprime en hoja **Tamaño Carta** cuántas piezas por modelo van a cada CEDI.
   - **`Descargar H.T. Completa (.xlsx)`** / **`Fotos SKU`** / **`Descargar Layout Oficial 16 Cols (.xlsx)`**: Descarga o imprime los formatos operativos para almacén y auditoría.
4. **Asignar Piezas, Sello y Remisión PDF:**
   - Presiona **`Asignar Sub-piezas Automáticamente`** para asignar seriales físicos (`PZ-2026-XXXX`) a cada tienda.
   - En cada sucursal puedes capturar/validar el **Sello Plástico** y abrir **`Remisión PDF`** para imprimir la hoja oficial **MARTELA** en **Tamaño Carta**.
5. **Confirmar Salida:**
   - Presiona **`Confirmar Despacho y Descontar Inventario`**. Las piezas se descuentan de **Bóveda** (pasan a `APARTADO_RUTA`) y el lote queda listo en **Ruta Logística / Entrega PLD**.
6. **Seguimiento Administrativo Coppel (sub-pestañas):**
   - Usa **`Cotizador Fix (3 Fuentes)`**, **`Facturas Serie C`**, **`Portal & Ventana 5d`** y **`Folios CEDI Chofer`** para completar la facturación y entrega en portal Coppel.
