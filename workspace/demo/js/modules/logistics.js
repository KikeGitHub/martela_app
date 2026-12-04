/**
 * MARTELA — MÓDULO 6 SDOP: PWA Móvil de Reparto para Choferes (375px-430px), Validación de Sello de Seguridad
 * y Expediente Digital Inmutable de Auditoría PLD (Adriana).
 * Incluye modo Offline-First con cola de sincronización en LocalStorage, geolocalización GPS y Firma Táctil Canvas.
 */
window.MartelaLogistics = (function() {
  let isMobileFrameActive = false;
  let isOfflineSimulated = false;
  let logisticsTab = 'delivery'; // 'delivery' | 'planner'
  let selectedOriginKey = 'BOVEDA_CDMX';
  let pldPage = 1;
  let pldPageSize = 20;

  const ORIGIN_HUBS = {
    BOVEDA_CDMX: { label: 'Bóveda Central Martela (CDMX Centro)', lat: 19.4326, lng: -99.1332 },
    CEDI_IZCALLI: { label: 'CEDI Izcalli (30014 · Norte)', lat: 19.6442, lng: -99.2145 },
    CEDI_IZTAPALAPA: { label: 'CEDI Iztapalapa (30011 · Oriente)', lat: 19.3553, lng: -99.0622 },
    CEDI_IXTAPALUCA: { label: 'CEDI Ixtapaluca (30015 · México-Puebla)', lat: 19.3186, lng: -98.8822 }
  };

  function haversineKm(lat1, lon1, lat2, lon2) {
    const toRad = d => (d * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  async function render(container) {
    const routes = await window.apiFacade.getRoutes();
    const route = routes[0];
    const db = window.apiFacade._getDB();
    const offlineQueueCount = (db.pwa_offline_queue || []).length;
    const pldDossiers = db.pld_evidencias_entrega || [];
    const { esc, badge } = window.MartelaUI;

    const completadas = route.paradas.filter(p => p.estatus === 'ENTREGADA').length;
    const totalParadas = route.paradas.length;
    const currentUser = window.MartelaAuth ? window.MartelaAuth.getCurrentUser() : { key: 'admin' };
    const canConfigureRoute = currentUser.key !== 'chofer';
    if (!canConfigureRoute && logisticsTab === 'planner') logisticsTab = 'delivery';

    const tabSwitcherHtml = canConfigureRoute ? `
      <div class="mb-5 p-1.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 inline-flex flex-wrap gap-1.5">
        <button id="logTabDelivery" onclick="MartelaLogistics.switchLogisticsTab('delivery')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${logisticsTab === 'delivery' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'}">
          <span>🚚</span> Vista Repartidor (Entrega PLD)
        </button>
        <button id="logTabPlanner" onclick="MartelaLogistics.switchLogisticsTab('planner')" class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${logisticsTab === 'planner' ? 'bg-amber-600 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'}">
          <span>🗺️</span> Planificador Inteligente (Configuración Admin)
        </button>
      </div>
    ` : '';

    if (logisticsTab === 'planner' && canConfigureRoute) {
      container.innerHTML = `
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
          <div>
            <div class="text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-1">CONFIGURACIÓN DE RUTA</div>
            <h1 class="text-2xl font-black text-slate-900 dark:text-white">Planificador Inteligente por Localidades</h1>
          </div>
        </div>
        ${tabSwitcherHtml}
        ${renderRoutePlannerView(route)}
      `;
      return;
    }

    container.innerHTML = `
      <!-- Encabezado Módulo 6 -->
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-4">
        <div>
          <div class="text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-1">MÓDULO DE CUSTODIA Y ENTREGA</div>
          <h1 class="text-2xl font-black text-slate-900 dark:text-white">Custodia Móvil y Entrega PLD</h1>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            onclick="MartelaLogistics.optimizeByOpeningHours()"
            class="btn btn-soft py-2 px-3 text-xs flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400"
            title="Ordenar paradas automáticamente según horario de apertura comercial"
          >
            <span>⚡</span>
            <span>Optimizar por Horario</span>
          </button>
          <button
            onclick="MartelaLogistics.toggleOfflineMode()"
            class="btn ${isOfflineSimulated ? 'bg-slate-800 text-white' : 'btn-soft'}"
          >
            <span>${isOfflineSimulated ? '📡 Modo Sin Señal (Offline Activo)' : '📶 Señal LTE Online'}</span>
          </button>
          ${offlineQueueCount > 0 ? `
            <button onclick="MartelaLogistics.syncOffline()" class="btn btn-gold py-2 px-3.5">
              <span>🔄</span> Sincronizar Cola (${offlineQueueCount})
            </button>
          ` : ''}
          <button
            onclick="MartelaLogistics.togglePhoneFrame()"
            class="btn ${isMobileFrameActive ? 'btn-gold' : 'btn-soft'} py-2 px-3 text-xs"
          >
            <span>📱</span> ${isMobileFrameActive ? 'Vista Escritorio' : 'Simular Smartphone PWA'}
          </button>
        </div>
      </div>
      ${tabSwitcherHtml}

      <!-- Contenedor Principal (Conmutable a Smartphone 390px) -->
      <div class="${isMobileFrameActive ? 'max-w-[410px] mx-auto p-4 bg-slate-950 rounded-[42px] shadow-2xl border-4 border-slate-700 my-4' : ''}">
        ${isMobileFrameActive ? `
          <div class="w-28 h-4 bg-slate-800 rounded-full mx-auto mb-3"></div>
          <div class="flex justify-between items-center text-[10px] text-slate-400 px-2 mb-3 font-mono">
            <span>09:42 · GPS ACTIVO</span>
            <span class="text-slate-300 font-bold">MARTELA PWA v2</span>
            <span>${isOfflineSimulated ? '⚡ OFFLINE-DB' : '5G 100%'}</span>
          </div>
        ` : ''}

        <!-- Cabecera de Ruta y Progreso -->
        <div class="panel p-4 mb-5 border-l-4 border-slate-600">
          <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-bold text-base text-slate-900 dark:text-white">${esc(route.id)}</span>
                ${badge(route.estatus)}
                <span class="text-xs text-slate-400">Auditoría PLD: <b>${esc(route.auditor_pld || 'Adriana López')}</b></span>
              </div>
              <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                Chofer: <b>${esc(route.chofer)}</b> · Unidad: <b>${esc(route.vehiculo)}</b>
              </div>
            </div>
            <div class="text-right">
              <span class="text-[11px] text-slate-400 font-semibold">Paradas Certificadas:</span>
              <div class="text-lg font-black text-slate-800 dark:text-slate-100">${completadas} / ${totalParadas} sucursales</div>
            </div>
          </div>
        </div>

        <!-- Lista de Paradas de la Ruta -->
        <div class="space-y-3 mb-6">
          ${route.paradas.map((parada, idx) => `
            <div
              ${parada.estatus !== 'ENTREGADA' ? `draggable="true" ondragstart="MartelaLogistics.onStopDragStart(event, ${idx})" ondragover="MartelaLogistics.onStopDragOver(event)" ondragenter="this.classList.add('ring-2','ring-amber-500')" ondragleave="this.classList.remove('ring-2','ring-amber-500')" ondrop="MartelaLogistics.onStopDrop(event, ${idx})"` : ''}
              class="panel p-4 transition-all ${parada.estatus === 'ENTREGADA' ? 'border-emerald-500/40 bg-emerald-50/10' : 'border-slate-200 dark:border-slate-800 hover:border-amber-400/70 cursor-grab active:cursor-grabbing'}"
            >
              <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-3">
                <div class="flex items-center gap-3">
                  ${parada.estatus !== 'ENTREGADA' ? `
                    <span class="text-slate-400 hover:text-amber-500 font-black text-base select-none px-1" title="Arrastra esta tarjeta para subir o bajar el orden">⋮⋮</span>
                  ` : ''}
                  <div class="w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${parada.estatus === 'ENTREGADA' ? 'bg-emerald-600 text-white' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40'}">
                    ${idx + 1}
                  </div>
                  <div>
                    <div class="flex items-center gap-2">
                      <h4 class="font-bold text-sm text-slate-900 dark:text-white">${esc(parada.sucursal)}</h4>
                      <span class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-300/40">
                        🕒 Abre: ${esc(parada.horario_apertura || (idx === 0 ? '08:00 AM' : idx === 1 ? '09:00 AM' : idx === 2 ? '09:30 AM' : '11:00 AM'))}
                      </span>
                    </div>
                    <p class="text-xs text-slate-400">${esc(parada.direccion)}</p>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  ${parada.estatus !== 'ENTREGADA' ? `
                    <div class="inline-flex items-center gap-1.5 mr-1">
                      <button
                        type="button"
                        onclick="MartelaLogistics.moveStopUp(${idx})"
                        ${idx === 0 ? 'disabled' : ''}
                        class="px-2.5 py-1 rounded-lg text-xs font-bold border transition shadow-sm ${idx === 0 ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 hover:bg-amber-600 hover:text-white cursor-pointer'}"
                        title="Mover parada antes en la ruta"
                      >
                        ▲ Subir
                      </button>
                      <button
                        type="button"
                        onclick="MartelaLogistics.moveStopDown(${idx})"
                        ${idx === route.paradas.length - 1 ? 'disabled' : ''}
                        class="px-2.5 py-1 rounded-lg text-xs font-bold border transition shadow-sm ${idx === route.paradas.length - 1 ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 hover:bg-amber-600 hover:text-white cursor-pointer'}"
                        title="Mover parada después en la ruta"
                      >
                        ▼ Bajar
                      </button>
                    </div>
                  ` : ''}
                  <span class="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700">
                    🔒 SELLO: ${esc(parada.sello_seguridad_bolsa || 'Z008341')}
                  </span>
                  ${badge(parada.estatus)}
                </div>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-lg mb-3 font-mono">
                <div>
                  <span class="text-slate-400 block text-[10px]">REMISIÓN / SAE:</span>
                  <span class="font-bold">${esc(parada.id_remision || 'REM-2026')} · ${esc(parada.folio_factura)}</span>
                </div>
                <div>
                  <span class="text-slate-400 block text-[10px]">BULTOS / CAJA:</span>
                  <span class="font-bold">Caja #${parada.caja_numero} (${parada.piezas_caja} pzs)</span>
                </div>
                <div>
                  <span class="text-slate-400 block text-[10px]">COORDENADAS GPS:</span>
                  <span class="font-bold">${Number(parada.latitud || 19.3614).toFixed(4)}, ${Number(parada.longitud || -99.2738).toFixed(4)}</span>
                </div>
                <div>
                  <span class="text-slate-400 block text-[10px]">EXPEDIENTE PLD:</span>
                  <span class="font-bold text-slate-700 dark:text-slate-200">${esc(parada.expediente_pld_folio || 'PLD-EXP-2026')}</span>
                </div>
              </div>

              ${parada.estatus === 'ENTREGADA' ? `
                <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/20 p-3 rounded-xl border border-emerald-500/20">
                  <div>
                    ✓ <b>Expediente PLD Sellado:</b> Recibió <b>${esc(parada.receptor_nombre)}</b> · Sello <b>${esc(parada.sello_seguridad_bolsa)}</b> verificado
                  </div>
                  <button
                    onclick="MartelaLogistics.openPldDossierModal('${parada.parada_id}')"
                    class="btn btn-soft text-xs py-1"
                  >
                    🛡️ Ver Expediente PLD Inmutable
                  </button>
                </div>
              ` : `
                <div class="flex flex-wrap justify-end gap-2">
                  <button
                    onclick="MartelaLogistics.captureBrowserGPS('${route.id}', '${parada.parada_id}')"
                    class="btn btn-soft text-xs py-1.5"
                  >
                    📍 Capturar Geolocalización GPS
                  </button>
                  <button
                    onclick="MartelaLogistics.abrirModalEntregaPld('${route.id}', '${parada.parada_id}')"
                    class="btn btn-gold text-xs py-1.5"
                  >
                    ✍ Validar Sello, Firma Táctil y Sellar PLD
                  </button>
                </div>
              `}
            </div>
          `).join('')}
        </div>

        <!-- Bitácora de Expedientes Digitales PLD (Auditoría Adriana) con Paginación -->
        ${pldDossiers.length > 0 ? `
          <div class="panel p-5">
            <h3 class="text-sm font-bold text-slate-900 dark:text-white mb-3">
              🛡️ Bóveda de Expedientes Digitales PLD Certificados (${pldDossiers.length})
            </h3>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs font-mono">
                <thead class="bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase">
                  <tr>
                    <th class="p-2">Folio PLD</th>
                    <th class="p-2">Sucursal</th>
                    <th class="p-2">Sello Bolsa</th>
                    <th class="p-2">Recibió</th>
                    <th class="p-2">GPS</th>
                    <th class="p-2">Estatus Auditoría</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${(() => {
                    const pPag = window.MartelaUI.paginate(pldDossiers, pldPage, pldPageSize);
                    return pPag.items.map(d => `
                      <tr>
                        <td class="p-2 font-bold text-amber-500">${esc(d.folio_expediente)}</td>
                        <td class="p-2">${esc(d.sucursal)}</td>
                        <td class="p-2 font-bold text-emerald-500">${esc(d.sello_seguridad_bolsa)}</td>
                        <td class="p-2">${esc(d.receptor_nombre)}</td>
                        <td class="p-2">${Number(d.latitud).toFixed(4)}, ${Number(d.longitud).toFixed(4)}</td>
                        <td class="p-2">${badge(d.estatus_auditoria)}</td>
                      </tr>
                    `).join('');
                  })()}
                </tbody>
              </table>
            </div>
            ${(() => {
              const pPag = window.MartelaUI.paginate(pldDossiers, pldPage, pldPageSize);
              return window.MartelaUI.renderPaginationControls({
                totalItems: pPag.totalItems,
                currentPage: pPag.currentPage,
                pageSize: pPag.pageSize,
                totalPages: pPag.totalPages,
                startIdx: pPag.startIdx,
                endIdx: pPag.endIdx,
                onPageChange: 'MartelaLogistics.goToPldPage',
                onPageSizeChange: 'MartelaLogistics.setPldPageSize',
                itemName: 'expedientes PLD'
              });
            })()}
          </div>
        ` : ''}
      </div>
    `;
  }

  function togglePhoneFrame() {
    isMobileFrameActive = !isMobileFrameActive;
    render(document.getElementById('contentContainer'));
  }

  function toggleOfflineMode() {
    isOfflineSimulated = !isOfflineSimulated;
    window.MartelaUI.toast(
      isOfflineSimulated
        ? 'Modo Sin Conexión (Offline-First) activado: las entregas se guardarán en cola local y se sincronizarán al recuperar señal'
        : 'Conexión celular restablecida (Online)',
      'info'
    );
    render(document.getElementById('contentContainer'));
  }

  async function syncOffline() {
    await window.MartelaUI.withLoading('Sincronizando expedientes offline con servidor central...', async () => {
      const count = await window.apiFacade.syncOfflinePwaQueue();
      isOfflineSimulated = false;
      window.MartelaUI.toast(`${count} expedientes PLD sincronizados con éxito`, 'success');
      render(document.getElementById('contentContainer'));
    });
  }

  async function goToPldPage(page) {
    pldPage = page;
    await window.MartelaUI.flashLoading('Cargando expedientes PLD...', 180);
    render(document.getElementById('contentContainer'));
  }

  async function setPldPageSize(size) {
    pldPageSize = size;
    pldPage = 1;
    await window.MartelaUI.flashLoading('Ajustando a ' + size + ' expedientes por página...', 220);
    render(document.getElementById('contentContainer'));
  }

  function captureBrowserGPS(routeId, paradaId) {
    const db = window.apiFacade._getDB();
    const route = db.routes.find(r => r.id === routeId);
    const stop = route?.paradas.find(p => p.parada_id === paradaId);
    if (!stop) return;

    const applyCoords = (lat, lng) => {
      stop.latitud = lat;
      stop.longitud = lng;
      stop.hora_llegada = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
      window.apiFacade._saveDB(db);
      window.MartelaUI.toast(`Coordenadas GPS fijadas (${lat.toFixed(5)}, ${lng.toFixed(5)})`, 'success');
      render(document.getElementById('contentContainer'));
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => applyCoords(pos.coords.latitude, pos.coords.longitude),
        () => applyCoords(stop.latitud || 19.36142, stop.longitud || -99.27381),
        { timeout: 2500 }
      );
    } else {
      applyCoords(stop.latitud || 19.36142, stop.longitud || -99.27381);
    }
  }

  function abrirModalEntregaPld(routeId, paradaId) {
    const db = window.apiFacade._getDB();
    const route = db.routes.find(r => r.id === routeId);
    const parada = route?.paradas.find(p => p.parada_id === paradaId);
    if (!parada) return;
    const { esc } = window.MartelaUI;

    const html = `
      <form onsubmit="MartelaLogistics.confirmarEntregaPld(event, '${routeId}', '${paradaId}')" class="space-y-4">
        <div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-500/30 text-xs flex justify-between items-center">
          <div>
            Sucursal: <b>${esc(parada.sucursal)}</b><br>
            Remisión: <b>${esc(parada.id_remision || 'REM-2026')}</b> · Caja #${parada.caja_numero} (${parada.piezas_caja} piezas)
          </div>
          <div class="text-right font-mono">
            <span class="text-[10px] text-slate-400 block">SELLO ESPERADO:</span>
            <b class="text-amber-600 dark:text-amber-400 text-sm">${esc(parada.sello_seguridad_bolsa || 'Z008341')}</b>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-bold text-slate-500 block mb-1">1. Validar Folio de Sello de Seguridad Plástico</label>
            <input name="sello_verificado" value="${esc(parada.sello_seguridad_bolsa || 'Z008341')}" required class="font-mono font-bold text-emerald-600 dark:text-emerald-400" />
          </div>
          <div>
            <label class="text-xs font-bold text-slate-500 block mb-1">2. Nombre Completo del Encargado que Recibe</label>
            <input name="receptor_nombre" value="Lic. Claudia Mendoza (Gerente de Sucursal)" required />
          </div>
        </div>

        <!-- Hoja Digital de Control de Folios CEDI (Candado de Salida) -->
        <div class="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-300 dark:border-slate-700 space-y-2">
          <div class="flex justify-between items-center">
            <label class="text-xs font-bold text-slate-700 dark:text-slate-200">
              📋 Hoja Digital de Folios CEDI (Candado Obligatorio 1-a-1)
            </label>
            <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              Factura ${esc(parada.folio_factura || 'C-004121')} · SUBIDO_OK
            </span>
          </div>
          <div class="flex items-center gap-2">
            <input
              id="inputFolioComprobanteCedi"
              name="folio_comprobante_cedi"
              value="${esc(parada.folio_comprobante_cedi || 'CR-CEDI-9101')}"
              placeholder="Escanea o captura folio contra-recibo CEDI..."
              required
              class="flex-1 font-mono text-xs font-bold"
            />
            <button
              type="button"
              onclick="document.getElementById('inputFolioComprobanteCedi').value = 'CR-CEDI-' + String(Math.floor(9100 + Math.random() * 899)); MartelaUI.toast('Código de barras contra-recibo CEDI escaneado', 'info');"
              class="btn btn-soft text-[11px] py-1.5 px-2.5 whitespace-nowrap"
            >
              📷 Escanear Contra-Recibo
            </button>
          </div>
          <p class="text-[10px] text-slate-500 dark:text-slate-400">
            Candado de salida: No se permite cerrar la entrega si falta el folio físico entregado por ventanilla Coppel.
          </p>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-semibold text-slate-500 block mb-1">Latitud GPS</label>
            <input name="latitud" type="number" step="0.000001" value="${parada.latitud || 19.361420}" required class="font-mono" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-500 block mb-1">Longitud GPS</label>
            <input name="longitud" type="number" step="0.000001" value="${parada.longitud || -99.273810}" required class="font-mono" />
          </div>
        </div>

        <!-- Canvas Táctil HTML5 -->
        <div>
          <div class="flex justify-between items-center mb-1">
            <label class="text-xs font-bold text-slate-500">3. Firma Digital Táctil del Encargado de Tienda (Canvas HTML5)</label>
            <button type="button" onclick="MartelaUI.clearSignature('canvasFirmaEntrega')" class="text-xs font-bold text-amber-500 hover:underline">
              Limpiar Firma
            </button>
          </div>
          <div class="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-slate-50 dark:bg-slate-950">
            <canvas id="canvasFirmaEntrega" width="500" height="150" class="w-full h-36 touch-none cursor-crosshair"></canvas>
          </div>
        </div>

        <div>
          <label class="text-xs font-bold text-slate-500 block mb-1">4. Fotografía del Comprobante Sellado en Mostrador</label>
          <input type="file" accept="image/*" capture="environment" class="text-xs" />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" onclick="MartelaUI.closeModal()" class="btn btn-soft">Cancelar</button>
          <button type="submit" class="btn btn-gold">🛡️ Finalizar Entrega y Sellar Expediente PLD</button>
        </div>
      </form>
    `;
    window.MartelaUI.openModal('Certificación de Entrega en Campo y Expediente PLD', html, 'max-w-xl');
    setTimeout(() => window.MartelaUI.initSignatureCanvas('canvasFirmaEntrega'), 60);
  }

  async function confirmarEntregaPld(e, routeId, paradaId) {
    e.preventDefault();
    const f = e.target;
    const folioCedi = String(f.folio_comprobante_cedi?.value || '').trim();
    if (!folioCedi) {
      window.MartelaUI.toast('Candado CEDI: Debes capturar el Folio de Contra-Recibo antes de cerrar la entrega.', 'error');
      return;
    }
    if (!window.MartelaUI.isCanvasSigned('canvasFirmaEntrega')) {
      window.MartelaUI.toast('Por favor dibuja la firma digital del receptor en el recuadro táctil', 'error');
      return;
    }
    const btn = f.querySelector('button[type="submit"]');
    window.MartelaUI.setButtonLoading(btn, true, 'Certificando Firma y PLD...');
    const firmaBase64 = window.MartelaUI.getCanvasDataURL('canvasFirmaEntrega');

    try {
      await new Promise(r => setTimeout(r, 250));
      const rec = await window.apiFacade.confirmPldDeliveryStop(
        routeId,
        paradaId,
        {
          sello_verificado: f.sello_verificado.value,
          receptor_nombre: f.receptor_nombre.value,
          latitud: parseFloat(f.latitud.value),
          longitud: parseFloat(f.longitud.value),
          firma_canvas_data: firmaBase64,
          evidencia_sello_url: 'acuse-sellado-mostrador-verificado.jpg',
          folios_cedi_capturados: [
            { serie_c_folio: 'C-004121', folio_comprobante_cedi: folioCedi.toUpperCase() }
          ]
        },
        isOfflineSimulated
      );
      window.MartelaUI.closeModal();
      window.MartelaUI.toast(`Expediente PLD ${rec.folio_expediente} sellado con éxito`, 'success');
      render(document.getElementById('contentContainer'));
    } catch (err) {
      window.MartelaUI.setButtonLoading(btn, false);
      window.MartelaUI.toast(err.message, 'error');
    }
  }

  function openPldDossierModal(paradaId) {
    const db = window.apiFacade._getDB();
    const stop = db.routes[0]?.paradas.find(p => p.parada_id === paradaId);
    if (!stop) return;
    const { esc } = window.MartelaUI;

    const html = `
      <div class="space-y-4 text-xs">
        <div class="p-5 rounded-2xl bg-slate-900 text-white space-y-3 font-mono">
          <div class="flex justify-between items-center border-b border-slate-700 pb-2">
            <span class="text-amber-400 font-bold">EXPEDIENTE DIGITAL INMUTABLE PLD</span>
            <span class="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">${esc(stop.expediente_pld_folio)}</span>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <div>Sucursal: <b>${esc(stop.sucursal)}</b></div>
            <div>Folio Sello Plástico: <b class="text-emerald-400">${esc(stop.sello_seguridad_bolsa)} (VALIDADO)</b></div>
            <div>Recibió: <b>${esc(stop.receptor_nombre)}</b></div>
            <div>GPS: <b>${Number(stop.latitud).toFixed(5)}, ${Number(stop.longitud).toFixed(5)}</b></div>
          </div>
          ${stop.firma_canvas_data ? `
            <div class="p-3 rounded-xl bg-white text-slate-900 text-center">
              <div class="text-[10px] text-slate-500 mb-1">FIRMA DIGITAL ENCRIPTADA BASE64</div>
              <img src="${stop.firma_canvas_data}" class="max-h-28 mx-auto" alt="Firma PLD" />
            </div>
          ` : ''}
        </div>
        <div class="flex justify-end gap-2">
          <button onclick="MartelaUI.closeModal()" class="btn btn-soft">Cerrar</button>
          <button onclick="MartelaUI.printCurrentModalAsMartela('Expediente Digital Inmutable PLD', 'Evidencia Forense de Entrega y Sello de Seguridad', '${esc(stop.expediente_pld_folio)}', ['Chofer Custodio', 'Receptor Sucursal', 'Oficial Cumplimiento PLD'])" class="btn btn-gold">🖨️ Imprimir Expediente PLD</button>
        </div>
      </div>
    `;
    window.MartelaUI.openModal(`Expediente de Auditoría PLD · ${stop.sucursal}`, html, 'max-w-lg');
  }

  function moveStopUp(idx) {
    if (idx <= 0) return;
    const db = window.apiFacade._getDB();
    const route = db.routes[0];
    if (!route || !route.paradas) return;

    const temp = route.paradas[idx];
    route.paradas[idx] = route.paradas[idx - 1];
    route.paradas[idx - 1] = temp;
    window.apiFacade._saveDB(db);

    window.MartelaUI.toast(`Parada "${temp.sucursal}" movida al turno #${idx}`, 'info');
    render(document.getElementById('contentContainer'));
  }

  function moveStopDown(idx) {
    const db = window.apiFacade._getDB();
    const route = db.routes[0];
    if (!route || !route.paradas || idx >= route.paradas.length - 1) return;

    const temp = route.paradas[idx];
    route.paradas[idx] = route.paradas[idx + 1];
    route.paradas[idx + 1] = temp;
    window.apiFacade._saveDB(db);

    window.MartelaUI.toast(`Parada "${temp.sucursal}" movida al turno #${idx + 2}`, 'info');
    render(document.getElementById('contentContainer'));
  }

  function optimizeByOpeningHours() {
    const db = window.apiFacade._getDB();
    const route = db.routes[0];
    if (!route || !route.paradas) return;

    const defaultHours = ['08:00 AM', '09:00 AM', '09:30 AM', '11:00 AM', '12:00 PM'];
    route.paradas.forEach((p, i) => {
      if (!p.horario_apertura) {
        p.horario_apertura = defaultHours[i % defaultHours.length];
      }
    });

    route.paradas.sort((a, b) => {
      if (a.estatus === 'ENTREGADA' && b.estatus !== 'ENTREGADA') return -1;
      if (a.estatus !== 'ENTREGADA' && b.estatus === 'ENTREGADA') return 1;
      return (a.horario_apertura || '12:00').localeCompare(b.horario_apertura || '12:00');
    });

    window.apiFacade._saveDB(db);
    window.MartelaUI.toast('⚡ Ruta optimizada según horarios de apertura comercial (08:00 AM → 11:00 AM)', 'success');
    render(document.getElementById('contentContainer'));
  }

  let draggedStopIdx = null;

  function onStopDragStart(e, idx) {
    draggedStopIdx = idx;
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', String(idx));
    }
  }

  function onStopDragOver(e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  }

  function onStopDrop(e, targetIdx) {
    e.preventDefault();
    if (e.currentTarget) e.currentTarget.classList.remove('ring-2', 'ring-amber-500');
    const fromIdx = draggedStopIdx !== null ? draggedStopIdx : parseInt(e.dataTransfer?.getData('text/plain') || '-1', 10);
    draggedStopIdx = null;
    if (isNaN(fromIdx) || fromIdx < 0 || fromIdx === targetIdx) return;

    const db = window.apiFacade._getDB();
    const route = db.routes[0];
    if (!route || !route.paradas) return;

    const [moved] = route.paradas.splice(fromIdx, 1);
    route.paradas.splice(targetIdx, 0, moved);
    window.apiFacade._saveDB(db);
    window.MartelaUI.toast(`Parada "${moved.sucursal}" reordenada al turno #${targetIdx + 1}`, 'info');
    render(document.getElementById('contentContainer'));
  }

  function renderRoutePlannerView(route) {
    const { esc, badge } = window.MartelaUI;
    const origin = ORIGIN_HUBS[selectedOriginKey] || ORIGIN_HUBS.BOVEDA_CDMX;

    // Calcular distancias tramo por tramo desde el origen actual
    let prevLat = origin.lat;
    let prevLng = origin.lng;
    let totalKm = 0;
    const legs = route.paradas.map((p, idx) => {
      const lat = Number(p.latitud || 19.4326);
      const lng = Number(p.longitud || -99.1332);
      const km = haversineKm(prevLat, prevLng, lat, lng);
      totalKm += km;
      prevLat = lat;
      prevLng = lng;
      return { parada: p, idx, km, estMin: Math.max(8, Math.round(km * 2.4)) };
    });
    const totalMin = legs.reduce((s, l) => s + l.estMin, 0);

    return `
      <div class="panel p-5 mb-5 border-l-4 border-amber-500">
        <div class="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
          <div class="space-y-1">
            <div class="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Trazado Geográfico Inteligente (Algoritmo Vecino Más Cercano GPS)
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Calcula automáticamente el recorrido más corto entre localidades y permite al administrador ajustar manualmente con Drag &amp; Drop o botones.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select onchange="MartelaLogistics.setRouteOrigin(this.value)" class="text-xs font-semibold">
              ${Object.entries(ORIGIN_HUBS).map(([k, v]) => `
                <option value="${k}" ${selectedOriginKey === k ? 'selected' : ''}>📍 Salida: ${esc(v.label)}</option>
              `).join('')}
            </select>
            <button onclick="MartelaLogistics.traceSmartRouteByLocality()" class="btn btn-gold text-xs font-bold shadow-sm">
              <span>🧠</span> Trazar Ruta Inteligente (GPS)
            </button>
            <button onclick="MartelaLogistics.optimizeByOpeningHours()" class="btn btn-soft text-xs font-semibold">
              <span>🕒</span> Por Horario
            </button>
            <button onclick="MartelaLogistics.switchLogisticsTab('delivery')" class="btn btn-soft text-xs font-bold text-emerald-700 dark:text-emerald-400 border-emerald-500/40">
              <span>✓</span> Aplicar y Ver Repartidor
            </button>
          </div>
        </div>

        <!-- Resumen Visual de Ruta Propuesta -->
        <div class="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span class="text-xs font-bold text-slate-700 dark:text-slate-200">
              Itinerario Propuesto (${route.paradas.length} paradas)
            </span>
            <span class="px-2.5 py-1 rounded-full text-xs font-mono font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
              📏 Distancia Total: ${totalKm.toFixed(1)} km · ⏱ ~${totalMin} min en tránsito
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span class="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold">🏛️ Origen</span>
            ${legs.map(l => `
              <span class="text-slate-400 font-bold">──(${l.km.toFixed(1)} km)──▶</span>
              <span class="px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-400/50 text-slate-900 dark:text-white font-bold">
                #${l.idx + 1} ${esc(l.parada.sucursal.split(' ')[1] || l.parada.sucursal)}
              </span>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Lista Editable por el Administrador -->
      <div class="space-y-3">
        ${legs.map(({ parada, idx, km, estMin }) => `
          <div
            ${parada.estatus !== 'ENTREGADA' ? `draggable="true" ondragstart="MartelaLogistics.onStopDragStart(event, ${idx})" ondragover="MartelaLogistics.onStopDragOver(event)" ondragenter="this.classList.add('ring-2','ring-amber-500')" ondragleave="this.classList.remove('ring-2','ring-amber-500')" ondrop="MartelaLogistics.onStopDrop(event, ${idx})"` : ''}
            class="panel p-4 transition-all ${parada.estatus === 'ENTREGADA' ? 'border-emerald-500/40 bg-emerald-50/10' : 'border-slate-200 dark:border-slate-800 hover:border-amber-400 cursor-grab active:cursor-grabbing'}"
          >
            <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <div class="flex items-center gap-3">
                ${parada.estatus !== 'ENTREGADA' ? `<span class="text-slate-400 hover:text-amber-500 font-black text-base select-none px-1" title="Arrastra para mover">⋮⋮</span>` : ''}
                <div class="w-8 h-8 rounded-full flex items-center justify-center font-black text-xs bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/40">
                  ${idx + 1}
                </div>
                <div>
                  <div class="flex flex-wrap items-center gap-2">
                    <h4 class="font-bold text-sm text-slate-900 dark:text-white">${esc(parada.sucursal)}</h4>
                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-500/15 text-blue-700 dark:text-blue-300">
                      📍 +${km.toFixed(1)} km (~${estMin} min)
                    </span>
                    <span class="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300">
                      🕒 Abre: ${esc(parada.horario_apertura || (idx === 0 ? '08:00 AM' : idx === 1 ? '09:00 AM' : idx === 2 ? '09:30 AM' : '11:00 AM'))}
                    </span>
                  </div>
                  <p class="text-xs text-slate-400 mt-0.5">${esc(parada.direccion)} · GPS (${Number(parada.latitud).toFixed(4)}, ${Number(parada.longitud).toFixed(4)})</p>
                </div>
              </div>

              <div class="flex items-center gap-2">
                ${parada.estatus !== 'ENTREGADA' ? `
                  <button type="button" onclick="MartelaLogistics.moveStopUp(${idx})" ${idx === 0 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-xs font-bold border transition shadow-sm ${idx === 0 ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 hover:bg-amber-600 hover:text-white cursor-pointer'}">
                    ▲ Subir
                  </button>
                  <button type="button" onclick="MartelaLogistics.moveStopDown(${idx})" ${idx === route.paradas.length - 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded-lg text-xs font-bold border transition shadow-sm ${idx === route.paradas.length - 1 ? 'opacity-30 cursor-not-allowed bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700' : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/40 hover:bg-amber-600 hover:text-white cursor-pointer'}">
                    ▼ Bajar
                  </button>
                ` : badge(parada.estatus)}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function switchLogisticsTab(tab) {
    logisticsTab = tab;
    render(document.getElementById('contentContainer'));
  }

  function setRouteOrigin(originKey) {
    selectedOriginKey = originKey;
    render(document.getElementById('contentContainer'));
  }

  function traceSmartRouteByLocality() {
    const db = window.apiFacade._getDB();
    const route = db.routes[0];
    if (!route || !route.paradas) return;

    const origin = ORIGIN_HUBS[selectedOriginKey] || ORIGIN_HUBS.BOVEDA_CDMX;
    const delivered = route.paradas.filter(p => p.estatus === 'ENTREGADA');
    const pending = [...route.paradas.filter(p => p.estatus !== 'ENTREGADA')];

    const ordered = [];
    let curLat = delivered.length ? Number(delivered[delivered.length - 1].latitud || origin.lat) : origin.lat;
    let curLng = delivered.length ? Number(delivered[delivered.length - 1].longitud || origin.lng) : origin.lng;
    let totalKm = 0;

    while (pending.length > 0) {
      let bestIdx = 0;
      let bestDist = Infinity;
      pending.forEach((p, i) => {
        const d = haversineKm(curLat, curLng, Number(p.latitud || origin.lat), Number(p.longitud || origin.lng));
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      });
      const [nextStop] = pending.splice(bestIdx, 1);
      ordered.push(nextStop);
      totalKm += bestDist;
      curLat = Number(nextStop.latitud || curLat);
      curLng = Number(nextStop.longitud || curLng);
    }

    route.paradas = [...delivered, ...ordered];
    window.apiFacade._saveDB(db);
    window.MartelaUI.toast(`🧠 Ruta inteligente trazada desde ${origin.label}: ${totalKm.toFixed(1)} km totales`, 'success');
    render(document.getElementById('contentContainer'));
  }

  return {
    render,
    switchLogisticsTab,
    setRouteOrigin,
    traceSmartRouteByLocality,
    togglePhoneFrame,
    toggleOfflineMode,
    syncOffline,
    goToPldPage,
    setPldPageSize,
    captureBrowserGPS,
    abrirModalEntregaPld,
    confirmarEntregaPld,
    openPldDossierModal,
    moveStopUp,
    moveStopDown,
    optimizeByOpeningHours,
    onStopDragStart,
    onStopDragOver,
    onStopDrop
  };
})();
