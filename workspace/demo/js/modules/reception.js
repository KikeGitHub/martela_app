/**
 * MARTELA — MÓDULO 2 SDOP: Recepción de Paquetería, Video-Evidencia y Mesa de Control de Calidad
 * Wizard de 2 pasos:
 * Paso 1: Registro de Guía (FedEx/Cometra), Bultos, Pesaje Bruto de Valija y Video-Evidencia de desempaque.
 * Paso 2: Grilla interactiva de inspección con Semáforo de Calidad (+1 Aprobado verde, +1 Reparación amarillo, +1 Merma rojo).
 */
window.MartelaReception = (function() {
  let activeReceptionId = 101;
  let wizardStep = 2; // Mostramos ambos pasos con conmutación rápida
  let currentPage = 1;
  let pageSize = 20;

  async function render(container) {
    const receptions = await window.apiFacade.getReceptions();
    const suppliers = await window.apiFacade.getSuppliers();
    const activeRec = receptions.find(r => r.id_recepcion === Number(activeReceptionId)) || receptions[0];
    if (activeRec) activeReceptionId = activeRec.id_recepcion;

    const { esc, badge, grams } = window.MartelaUI;

    // Totales del semáforo de la recepción activa
    const rows = activeRec?.inspecciones || [];
    const totalRecibidas = rows.reduce((s, r) => s + r.piezas_recibidas, 0);
    const totalAprobadas = rows.reduce((s, r) => s + r.piezas_aprobadas, 0);
    const totalReparacion = rows.reduce((s, r) => s + r.piezas_reparacion_interna, 0);
    const totalMerma = rows.reduce((s, r) => s + r.piezas_merma_fundicion, 0);
    const totalClasificadas = totalAprobadas + totalReparacion + totalMerma;
    const pendientesConteo = Math.max(0, totalRecibidas - totalClasificadas);

    container.innerHTML = `
      <!-- Encabezado Módulo 2 -->
      <div class="mb-5">
        <div class="text-[11px] uppercase tracking-widest text-slate-500 font-bold mb-1">MÓDULO DE RECEPCIÓN</div>
        <h1 class="text-2xl font-black text-slate-900 dark:text-white">Recepción, Video-Evidencia y Mesa de Calidad</h1>
      </div>

      <!-- Stepper Visual de 2 Pasos (Recepción & Calidad) -->
      <div class="mb-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1 rounded-xl bg-slate-200/80 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 shadow-sm max-w-xl">
          <button
            id="stepBtn-rec-valija"
            onclick="MartelaReception.setStep(1)"
            class="flex items-center gap-2.5 p-2 rounded-lg transition-all text-left ${wizardStep === 1 ? 'bg-slate-800 text-white font-bold shadow-sm border border-slate-900' : 'bg-white dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:border-slate-400 border border-slate-200 dark:border-slate-700/60'}"
          >
            <span class="w-6 h-6 rounded flex items-center justify-center font-bold text-xs flex-shrink-0 ${wizardStep === 1 ? 'bg-slate-950 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">1</span>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-bold leading-tight flex items-center gap-1.5">
                <span>📦</span> Paso 1: Registro de Valija
              </div>
              <div class="text-[11px] ${wizardStep === 1 ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'} font-normal">
                Guía FedEx &amp; Video Desempaque
              </div>
            </div>
          </button>

          <button
            id="stepBtn-rec-calidad"
            onclick="MartelaReception.setStep(2)"
            class="flex items-center gap-2.5 p-2 rounded-lg transition-all text-left ${wizardStep === 2 ? 'bg-slate-800 text-white font-bold shadow-sm border border-slate-900' : 'bg-white dark:bg-slate-900/80 text-slate-700 dark:text-slate-300 hover:border-slate-400 border border-slate-200 dark:border-slate-700/60'}"
          >
            <span class="w-6 h-6 rounded flex items-center justify-center font-bold text-xs flex-shrink-0 ${wizardStep === 2 ? 'bg-slate-950 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'}">2</span>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-bold leading-tight flex items-center gap-1.5">
                <span>🔬</span> Paso 2: Mesa de Calidad
              </div>
              <div class="text-[11px] ${wizardStep === 2 ? 'text-slate-300' : 'text-slate-500 dark:text-slate-400'} font-normal">
                Semáforo de Inspección &amp; Merma
              </div>
            </div>
          </button>
        </div>
      </div>

      <!-- Selector de Valijas / Recepciones Recientes -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
        ${receptions.map(rec => `
          <div
            onclick="MartelaReception.selectReception(${rec.id_recepcion})"
            class="panel p-3.5 cursor-pointer transition border-l-4 ${rec.id_recepcion === activeReceptionId ? 'border-slate-800 dark:border-slate-300 bg-slate-50/80 dark:bg-slate-800/60 ring-1 ring-slate-400/20' : 'border-slate-300 dark:border-slate-700 opacity-80 hover:opacity-100'}"
          >
            <div class="flex justify-between items-start gap-2">
              <div>
                <div class="flex items-center gap-2">
                  <span class="font-mono font-bold text-sm text-slate-900 dark:text-white">${esc(rec.folio_recepcion)}</span>
                  <span class="font-mono text-xs text-slate-700 dark:text-slate-300 font-semibold">${esc(rec.guia_tracking)}</span>
                </div>
                <div class="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
                  [${esc(rec.pais_origen)}] ${esc(rec.proveedor_nombre)} · ${esc(rec.paqueteria)}
                </div>
              </div>
              ${badge(rec.estatus)}
            </div>
            <div class="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap justify-between items-center text-[11px] text-slate-500">
              <span>📦 <b>${rec.total_bultos} bultos</b> · Peso Bruto: <b>${grams(rec.peso_bruto_paquete_g, 2)}</b></span>
              <button
                type="button"
                onclick="event.stopPropagation(); MartelaReception.openVideoModal('${esc(rec.guia_tracking)}', '${esc(rec.url_video_evidencia)}', '${esc(rec.proveedor_nombre)}')"
                class="text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-semibold flex items-center gap-1"
              >
                <span>🎥</span> Ver Video-Evidencia
              </button>
            </div>
          </div>
        `).join('')}
      </div>

      ${wizardStep === 1 ? `
        <!-- ============================================================== -->
        <!-- WIZARD PASO 1: ALTA DE GUÍA, PESAJE DE VALIJA Y VIDEO EVIDENCIA -->
        <!-- ============================================================== -->
        <div class="panel p-5 mb-5 border border-slate-200 dark:border-slate-800">
          <div class="flex items-center justify-between mb-4">
            <div>
              <span class="text-[11px] font-bold uppercase text-slate-500">Wizard Paso 1 de 2</span>
              <h3 class="text-base font-bold text-slate-900 dark:text-white">Registro de Valija Consolidada y Video de Desempaque</h3>
            </div>
            <span class="text-xs text-slate-400">Responsable: David Morales (Almacén)</span>
          </div>

          <form onsubmit="MartelaReception.handleCreateReception(event)" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Guía de Tracking (FedEx / Cometra / DHL)</label>
                <input name="guia_tracking" placeholder="Ej. FDX-88492019-CN" value="FDX-88492019-CN" required class="font-mono" />
              </div>
              <div>
                <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Empresa Transportista / Valores</label>
                <select name="paqueteria">
                  <option value="FedEx International Priority">FedEx International Priority (Aduana)</option>
                  <option value="Cometra Traslado de Valores">Cometra Traslado Blindado</option>
                  <option value="DHL Express Global">DHL Express Global</option>
                </select>
              </div>
              <div>
                <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Proveedor Origen</label>
                <select name="id_proveedor">
                  ${suppliers.map(s => `<option value="${s.id}">[${esc(s.pais_origen)}] ${esc(s.razon_social)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Total de Bultos / Cajas Internas</label>
                <input name="total_bultos" type="number" min="1" value="3" required />
              </div>
              <div>
                <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Peso Bruto de Valija Completa (g)</label>
                <input name="peso_bruto_paquete_g" type="number" step="0.01" min="1" value="1945.80" required class="font-mono" />
              </div>
              <div>
                <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">URL / Archivo de Video-Evidencia Continua</label>
                <input name="url_video_evidencia" type="url" value="https://storage.martela.mx/evidencias/2026-10/unboxing-FDX-88492019-cam01.mp4" required />
              </div>
            </div>

            <div>
              <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Observaciones de Sellos Aduanales / Empaque Exterior</label>
              <textarea name="observaciones" rows="2" placeholder="Cinta de seguridad intacta, apertura iniciada bajo cámara cenital #1...">Cinta de seguridad aduanal verificada bajo cámara cenital #1 sin violaciones.</textarea>
            </div>

            <div class="flex justify-end gap-2">
              <button type="button" onclick="MartelaReception.setStep(2)" class="btn btn-soft">Ir a Mesa de Calidad →</button>
              <button type="submit" class="btn btn-gold">💾 Registrar Recepción y Pasar a Inspección (Paso 2)</button>
            </div>
          </form>
        </div>
      ` : ''}

      <!-- ============================================================== -->
      <!-- WIZARD PASO 2: MESA DE CONTROL DE CALIDAD Y SEMÁFORO INTERACTIVO -->
      <!-- ============================================================== -->
      <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-5">
        <div class="panel p-3.5 border-l-4 border-slate-500">
          <div class="text-[11px] font-bold uppercase text-slate-400">Piezas en Valija (${esc(activeRec?.folio_recepcion)})</div>
          <div class="text-xl font-black text-slate-900 dark:text-white mt-1">${totalRecibidas} pzs</div>
          <div class="text-[11px] text-slate-500">${pendientesConteo} pendientes</div>
        </div>

        <div class="panel p-3.5 border-l-4 border-emerald-600 bg-emerald-50/20 dark:bg-emerald-950/10">
          <div class="text-[11px] font-bold uppercase text-emerald-700 dark:text-emerald-400">🟢 Aprobadas → Báscula</div>
          <div class="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-1">${totalAprobadas} pzs</div>
          <div class="text-[11px] text-slate-500">Pasan a Pesaje (Módulo 3)</div>
        </div>

        <div class="panel p-3.5 border-l-4 border-amber-600 bg-amber-50/20 dark:bg-amber-950/10 cursor-pointer hover:ring-2 hover:ring-amber-500/40 transition" onclick="MartelaReception.openRepairMermaBreakdownModal(${activeRec?.id_recepcion})" title="Clic para ver desglose técnico de piezas en taller">
          <div class="text-[11px] font-bold uppercase text-amber-700 dark:text-amber-400 flex items-center justify-between">
            <span>🟡 Taller Reparación</span>
            <span class="text-[10px] font-semibold underline">Ver Detalle ↗</span>
          </div>
          <div class="text-xl font-black text-amber-700 dark:text-amber-400 mt-1">${totalReparacion} pzs</div>
          <div class="text-[11px] text-slate-500">Falta circonia o reasa</div>
        </div>

        <div class="panel p-3.5 border-l-4 border-rose-600 bg-rose-50/20 dark:bg-rose-950/10 cursor-pointer hover:ring-2 hover:ring-rose-500/40 transition" onclick="MartelaReception.openRepairMermaBreakdownModal(${activeRec?.id_recepcion})" title="Clic para ver desglose de mermas enviadas a fundición">
          <div class="text-[11px] font-bold uppercase text-rose-700 dark:text-rose-400 flex items-center justify-between">
            <span>🔴 Merma Fundición</span>
            <span class="text-[10px] font-semibold underline">Ver Detalle ↗</span>
          </div>
          <div class="text-xl font-black text-rose-700 dark:text-rose-400 mt-1">${totalMerma} pzs</div>
          <div class="text-[11px] text-slate-500">Crisol de fundición</div>
        </div>
      </div>

      <div class="panel overflow-hidden mb-6 shadow-sm">
        <div class="px-5 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row justify-between sm:items-center gap-3 bg-slate-50 dark:bg-slate-900/50">
          <div>
            <h3 class="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <span>Mesa de Control de Calidad</span>
              <span class="text-[11px] font-normal text-slate-400">· Guía ${esc(activeRec?.guia_tracking)} (${esc(activeRec?.proveedor_nombre)})</span>
            </h3>
            <p class="text-[11px] text-slate-400">Semáforo de Calidad (+1) para clasificar cada pieza física en tiempo real.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              onclick="MartelaReception.openRepairMermaBreakdownModal(${activeRec?.id_recepcion})"
              class="btn btn-soft text-xs py-1.5 px-3 flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400 border-amber-300 dark:border-amber-700/50"
              title="Ver bitácora técnica de piezas enviadas a taller o fundición"
            >
              <span>📋</span> Detalle Reparación (${totalReparacion}) &amp; Merma (${totalMerma})
            </button>
            <button
              onclick="MartelaReception.openVideoModal('${esc(activeRec?.guia_tracking)}', '${esc(activeRec?.url_video_evidencia)}', '${esc(activeRec?.proveedor_nombre)}')"
              class="btn btn-soft text-xs py-1.5 px-3"
            >
              🎥 Ver Video Desempaque
            </button>
            <button
              onclick="MartelaReception.finalizeConciliation(${activeRec?.id_recepcion})"
              class="btn btn-gold text-xs py-1.5 px-3"
            >
              ✓ Cerrar Acta y Enviar a Báscula
            </button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 uppercase font-mono text-[11px] font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th class="px-3 py-2.5">SKU / Modelo</th>
                <th class="px-3 py-2.5 text-center">Recibidas</th>
                <th class="px-3 py-2.5 text-center">🟢 Aprobadas</th>
                <th class="px-3 py-2.5 text-center">🟡 Reparación</th>
                <th class="px-3 py-2.5 text-center">🔴 Merma</th>
                <th class="px-3 py-2.5 text-center">Semáforo de Acción Rápida</th>
                <th class="px-3 py-2.5">Observaciones Técnicas</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${(() => {
                const recPag = window.MartelaUI.paginate(rows, currentPage, pageSize);
                return recPag.items.map(r => {
                  const clasif = r.piezas_aprobadas + r.piezas_reparacion_interna + r.piezas_merma_fundicion;
                  const completo = clasif === r.piezas_recibidas;
                  return `
                    <tr class="hover:bg-slate-100/80 dark:hover:bg-slate-800/50 transition h-10 border-b border-slate-200 dark:border-slate-800 text-xs">
                      <td class="px-3 py-2 whitespace-nowrap">
                        <div class="flex items-center gap-1.5">
                          <span class="font-mono font-bold text-slate-800 dark:text-slate-100">${esc(r.sku_14 || r.sku)}</span>
                          <span class="text-[11px] font-semibold text-slate-500">(${esc(r.modelo_martela || r.sku)})</span>
                          <span class="text-[11px] text-slate-400 truncate max-w-[180px]" title="${esc(r.descripcion)}">· ${esc(r.descripcion)}</span>
                        </div>
                      </td>
                      <td class="px-3 py-2 text-center whitespace-nowrap font-mono">
                        <span class="font-bold text-slate-800 dark:text-slate-200">${r.piezas_recibidas}</span>
                        <span class="text-[10px] ${completo ? 'text-emerald-600 font-bold' : 'text-slate-400'}">(${clasif}/${r.piezas_recibidas})</span>
                      </td>
                      <td class="px-3 py-2 text-center whitespace-nowrap">
                        <span class="px-2 py-0.5 rounded font-mono text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                          ${r.piezas_aprobadas}
                        </span>
                      </td>
                      <td class="px-3 py-2 text-center whitespace-nowrap">
                        <span class="px-2 py-0.5 rounded font-mono text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                          ${r.piezas_reparacion_interna}
                        </span>
                      </td>
                      <td class="px-3 py-2 text-center whitespace-nowrap">
                        <span class="px-2 py-0.5 rounded font-mono text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
                          ${r.piezas_merma_fundicion}
                        </span>
                      </td>
                      <td class="px-3 py-2 text-center whitespace-nowrap">
                        <div class="inline-flex items-center gap-1">
                          <button
                            onclick="MartelaReception.bumpSemaphore(${r.id_inspeccion}, 'APROBADA', 1)"
                            class="px-2 py-0.5 rounded font-semibold text-xs bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm transition"
                            title="Enviar a Báscula Digital"
                          >
                            +1 Aprobado
                          </button>
                          <button
                            onclick="MartelaReception.bumpSemaphore(${r.id_inspeccion}, 'REPARACION', 1)"
                            class="px-2 py-0.5 rounded font-semibold text-xs bg-amber-500 hover:bg-amber-600 text-slate-950 shadow-sm transition"
                            title="Enviar a Taller de Reparación Interna"
                          >
                            +1 Reparación
                          </button>
                          <button
                            onclick="MartelaReception.bumpSemaphore(${r.id_inspeccion}, 'MERMA', 1)"
                            class="px-2 py-0.5 rounded font-semibold text-xs bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition"
                            title="Enviar a Charola de Pedacería para Fundición"
                          >
                            +1 Merma
                          </button>
                          <button
                            onclick="MartelaReception.resetRowForDemo(${r.id_inspeccion})"
                            class="px-1.5 py-0.5 rounded text-[11px] bg-slate-200 dark:bg-slate-700 text-slate-500 hover:text-slate-900"
                            title="Reiniciar conteo de esta fila para probar el semáforo"
                          >
                            ↺
                          </button>
                        </div>
                      </td>
                      <td class="px-3 py-2 text-slate-500 dark:text-slate-400 truncate max-w-xs text-[11px]">
                        ${esc(r.observaciones_tecnicas)}
                      </td>
                    </tr>
                  `;
                }).join('');
              })()}
            </tbody>
          </table>
        </div>
        ${(() => {
          const recPag = window.MartelaUI.paginate(rows, currentPage, pageSize);
          return window.MartelaUI.renderPaginationControls({
            totalItems: recPag.totalItems,
            currentPage: recPag.currentPage,
            pageSize: recPag.pageSize,
            totalPages: recPag.totalPages,
            startIdx: recPag.startIdx,
            endIdx: recPag.endIdx,
            onPageChange: 'MartelaReception.goToPage',
            onPageSizeChange: 'MartelaReception.setPageSize',
            itemName: 'modelos en inspección'
          });
        })()}
      </div>
    `;
  }

  function setStep(stepNum) {
    wizardStep = stepNum;
    render(document.getElementById('contentContainer'));
  }

  function selectReception(idRec) {
    activeReceptionId = Number(idRec);
    render(document.getElementById('contentContainer'));
  }

  async function handleCreateReception(e) {
    e.preventDefault();
    const f = e.target;
    const submitBtn = f.querySelector('button[type="submit"]');
    window.MartelaUI.setButtonLoading(submitBtn, true, 'Registrando Valija y Video...');

    try {
      await new Promise(r => setTimeout(r, 280));
      const created = await window.apiFacade.createPackageReception({
        guia_tracking: f.guia_tracking.value.trim(),
        paqueteria: f.paqueteria.value,
        id_proveedor: Number(f.id_proveedor.value),
        total_bultos: Number(f.total_bultos.value),
        peso_bruto_paquete_g: parseFloat(f.peso_bruto_paquete_g.value),
        url_video_evidencia: f.url_video_evidencia.value.trim(),
        observaciones: f.observaciones.value.trim()
      });
      activeReceptionId = created.id_recepcion;
      wizardStep = 2;
      window.MartelaUI.closeModal();
      window.MartelaUI.toast(`Valija ${created.guia_tracking} registrada. Iniciando Mesa de Calidad.`, 'success');
      render(document.getElementById('contentContainer'));
    } catch (err) {
      window.MartelaUI.setButtonLoading(submitBtn, false);
      window.MartelaUI.toast(err.message, 'error');
    }
  }

  async function openNewReceptionModal() {
    const suppliers = await window.apiFacade.getSuppliers();
    const { esc } = window.MartelaUI;

    const html = `
      <form onsubmit="MartelaReception.handleCreateReception(event)" class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Guía de Tracking (FedEx / Cometra / DHL)</label>
            <input name="guia_tracking" placeholder="Ej. FDX-88492019-CN" value="FDX-88492019-CN" required class="font-mono" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Empresa Transportista / Valores</label>
            <select name="paqueteria">
              <option value="FedEx International Priority">FedEx International Priority (Aduana)</option>
              <option value="Cometra Traslado de Valores">Cometra Traslado Blindado</option>
              <option value="DHL Express Global">DHL Express Global</option>
            </select>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Proveedor Origen</label>
            <select name="id_proveedor">
              ${suppliers.map(s => `<option value="${s.id}">[${esc(s.pais_origen)}] ${esc(s.razon_social)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Total de Bultos / Cajas</label>
            <input name="total_bultos" type="number" min="1" value="3" required />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Peso Bruto Valija Completa (g)</label>
            <input name="peso_bruto_paquete_g" type="number" step="0.01" min="1" value="1945.80" required class="font-mono" />
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">URL Video-Evidencia</label>
            <input name="url_video_evidencia" type="url" value="https://storage.martela.mx/evidencias/2026-10/unboxing-FDX-88492019-cam01.mp4" required />
          </div>
        </div>

        <div>
          <label class="text-xs font-semibold text-slate-500 dark:text-slate-400 block mb-1">Observaciones de Sellos / Empaque</label>
          <textarea name="observaciones" rows="2" placeholder="Sellos de seguridad intactos...">Sellos de seguridad intactos verificados bajo cámara cenital #1 sin violaciones.</textarea>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <button type="button" onclick="MartelaUI.closeModal()" class="btn btn-soft">Cancelar</button>
          <button type="submit" class="btn btn-gold">💾 Registrar Valija & Abrir Mesa de Calidad</button>
        </div>
      </form>
    `;
    window.MartelaUI.openModal('Registro de Valija Consolidada y Video-Evidencia', html, 'max-w-2xl');
  }

  async function bumpSemaphore(idInspeccion, bucket, delta) {
    try {
      await window.apiFacade.updateQualitySemaphore(idInspeccion, bucket, delta);
      render(document.getElementById('contentContainer'));
    } catch (err) {
      window.MartelaUI.toast(err.message, 'error');
    }
  }

  function resetRowForDemo(idInspeccion) {
    const db = window.apiFacade._getDB();
    const row = (db.inspecciones_calidad || []).find(i => i.id_inspeccion === Number(idInspeccion));
    if (row) {
      row.piezas_aprobadas = Math.max(0, row.piezas_recibidas - 5);
      row.piezas_reparacion_interna = 0;
      row.piezas_merma_fundicion = 0;
      window.apiFacade._saveDB(db);
      window.MartelaUI.toast('Se liberaron 5 piezas en el renglón para probar los botones +1 del Semáforo', 'info');
      render(document.getElementById('contentContainer'));
    }
  }

  async function goToPage(page) {
    currentPage = page;
    await window.MartelaUI.flashLoading('Cargando modelos de inspección...', 180);
    render(document.getElementById('contentContainer'));
  }

  async function setPageSize(size) {
    pageSize = size;
    currentPage = 1;
    await window.MartelaUI.flashLoading('Ajustando a ' + size + ' modelos por página...', 220);
    render(document.getElementById('contentContainer'));
  }

  async function finalizeConciliation(idRecepcion) {
    await window.MartelaUI.withLoading('Cerrando acta de inspección y transfiriendo piezas aprobadas a Báscula Digital...', async () => {
      try {
        const rec = await window.apiFacade.completeQualityInspection(idRecepcion);
        window.MartelaUI.toast(`Dictamen registrado (${rec.estatus}). Piezas aprobadas listas en Báscula Digital.`, 'success');
        render(document.getElementById('contentContainer'));
      } catch (err) {
        window.MartelaUI.toast(err.message, 'error');
      }
    });
  }

  function openVideoModal(guia, url, proveedor) {
    const { esc } = window.MartelaUI;
    const html = `
      <div class="space-y-4">
        <div class="p-3 rounded-xl bg-slate-900 text-white flex items-center justify-between text-xs">
          <div>
            <span class="text-emerald-400 font-bold">● REC CÁMARA CENITAL ADUANA #01</span> · Guía: <b class="font-mono">${esc(guia)}</b>
          </div>
          <span class="font-mono text-amber-400">1080p · 60 FPS · SIN CORTES</span>
        </div>

        <div class="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 aspect-video flex flex-col items-center justify-center p-6 text-center">
          <div class="text-4xl mb-2">🎥</div>
          <div class="text-sm font-bold text-white">Evidencia de Desempaque Continuo — ${esc(proveedor)}</div>
          <div class="text-xs text-slate-400 font-mono mt-1 break-all">${esc(url)}</div>
          <div class="mt-4 inline-flex items-center gap-3 px-4 py-2 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-mono">
            <span>⏱ 00:14:22 / 00:18:40</span>
            <span>·</span>
            <span>Báscula Valija: Verificada</span>
          </div>
        </div>

        <div class="flex justify-end">
          <button onclick="MartelaUI.closeModal()" class="btn btn-gold">Cerrar Visor de Evidencia</button>
        </div>
      </div>
    `;
    window.MartelaUI.openModal(`Video-Evidencia de Recepción · ${guia}`, html, 'max-w-2xl');
  }

  function openRepairMermaBreakdownModal(receptionId) {
    const db = window.apiFacade._getDB();
    const activeRec = db.receptions.find(r => r.id_recepcion === receptionId) || db.receptions[0];
    const rows = (db.reception_items || []).filter(i => i.id_recepcion === activeRec.id_recepcion);
    const { esc } = window.MartelaUI;

    const itemsWithIssues = rows.filter(r => (r.piezas_reparacion_interna > 0 || r.piezas_merma_fundicion > 0));

    const defectMap = {
      '07502278209688': { motivo: 'Circonia central desalineada (requiere re-engaste fino)', destino: 'Taller Joyero Interno — David Morales' },
      '07502278209695': { motivo: 'Broche perico flojo / resorte con fatiga', destino: 'Taller Joyero Interno — David Morales' },
      '07502278209701': { motivo: 'Eslabón con torcedura visible en cierre', destino: 'Taller Joyero Interno — David Morales' },
      '07502278209718': { motivo: 'Poro abierto en fundición de reasa / micro-fractura', destino: 'Charola de Fundición / Retorno Proveedor' },
      '07502278209725': { motivo: 'Asimetría grave en bisel de corazón', destino: 'Charola de Fundición / Crisol' }
    };

    const modalHtml = `
      <div class="space-y-4">
        <div class="p-4 rounded-xl bg-slate-900 text-white flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <div class="text-xs text-amber-400 font-bold tracking-wider uppercase">Bitácora Técnica de Calidad y Rechazos</div>
            <div class="text-base font-black">Valija: ${esc(activeRec.folio_recepcion)} · Guía ${esc(activeRec.guia_tracking)}</div>
            <div class="text-[11px] text-slate-300">Proveedor: ${esc(activeRec.proveedor_nombre)} · Responsable: David Morales</div>
          </div>
          <div class="text-right font-mono">
            <span class="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-500/30">
              ${activeRec.piezas_reparacion_interna || rows.reduce((s, r) => s + r.piezas_reparacion_interna, 0)} Reparación · ${activeRec.piezas_merma_fundicion || rows.reduce((s, r) => s + r.piezas_merma_fundicion, 0)} Merma
            </span>
          </div>
        </div>

        <div class="overflow-x-auto max-h-80 border border-slate-200 dark:border-slate-800 rounded-xl">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-mono text-[11px] uppercase font-bold sticky top-0">
              <tr>
                <th class="p-2.5">SKU / Modelo</th>
                <th class="p-2.5 text-center">Clasificación</th>
                <th class="p-2.5">Defecto Técnico Detectado</th>
                <th class="p-2.5">Destino Físico</th>
                <th class="p-2.5 text-center">Estatus</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${itemsWithIssues.length > 0 ? itemsWithIssues.map(item => {
                const def = defectMap[item.sku_14] || { motivo: item.observaciones_tecnicas || 'Ajuste de broche / engaste', destino: item.piezas_reparacion_interna > 0 ? 'Taller Joyero Interno' : 'Charola Fundición' };
                return `
                  <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td class="p-2.5">
                      <div class="font-mono font-bold text-slate-900 dark:text-white">${esc(item.sku_14 || item.sku)}</div>
                      <div class="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">${esc(item.modelo_martela)}</div>
                      <div class="text-[10px] text-slate-400">${esc(item.descripcion)}</div>
                    </td>
                    <td class="p-2.5 text-center font-mono">
                      ${item.piezas_reparacion_interna > 0 ? `
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 mb-1">
                          🟡 ${item.piezas_reparacion_interna} pz Taller
                        </span><br/>
                      ` : ''}
                      ${item.piezas_merma_fundicion > 0 ? `
                        <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
                          🔴 ${item.piezas_merma_fundicion} pz Merma
                        </span>
                      ` : ''}
                    </td>
                    <td class="p-2.5 text-slate-700 dark:text-slate-300 font-medium text-[11px]">
                      ${esc(def.motivo)}
                    </td>
                    <td class="p-2.5 text-slate-600 dark:text-slate-400 text-[11px]">
                      <span class="font-mono font-semibold">${esc(def.destino)}</span>
                    </td>
                    <td class="p-2.5 text-center">
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold ${item.piezas_reparacion_interna > 0 ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300/40' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-300/40'}">
                        ${item.piezas_reparacion_interna > 0 ? 'EN ESPERA REPARACIÓN' : 'REGISTRADO MERMA'}
                      </span>
                    </td>
                  </tr>
                `;
              }).join('') : `
                <tr>
                  <td colspan="5" class="p-6 text-center text-slate-400">
                    No se han registrado rechazos o mermas en esta valija aún. Utiliza los botones +1 del semáforo para clasificar piezas.
                  </td>
                </tr>
              `}
            </tbody>
          </table>
        </div>

        <div class="flex justify-between items-center pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
          <div class="text-slate-500 text-[11px]">
            Bitácora formal de trazabilidad para Taller Joyero y solicitud de Nota de Crédito.
          </div>
          <div class="flex items-center gap-2">
            <button onclick="MartelaUI.printCurrentModalAsMartela('Bitácora de Taller Reparación y Mermas', 'Control de Calidad en Recepción de Valijas', '${esc(activeRec.guia_tracking)}', ['Inspección Calidad', 'Taller Joyero Interno', 'Autorizó Gerencia'])" class="btn btn-soft text-xs py-1.5 px-3">
              🖨️ Imprimir Hoja de Taller
            </button>
            <button onclick="MartelaUI.closeModal()" class="btn btn-gold text-xs py-1.5 px-4">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    `;

    window.MartelaUI.openModal(`Bitácora de Taller Reparación & Mermas · ${activeRec.guia_tracking}`, modalHtml, 'max-w-2xl');
  }

  return {
    render,
    setStep,
    selectReception,
    goToPage,
    setPageSize,
    handleCreateReception,
    openNewReceptionModal,
    bumpSemaphore,
    resetRowForDemo,
    finalizeConciliation,
    openVideoModal,
    openRepairMermaBreakdownModal
  };
})();

