/**
 * MARTELA — Utilidades UI, Modales, Canvas de Firma, SheetJS Excel & Notificaciones
 */
window.MartelaUI = (function() {
  function money(val) {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      maximumFractionDigits: 2
    }).format(Number(val) || 0);
  }

  function grams(val, dec = 2) {
    return (Number(val) || 0).toFixed(dec) + ' g';
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, c => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c]));
  }

  function badge(status) {
    const s = String(status || '').toUpperCase();
    let bg = 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300';

    if (s.includes('DISPONIBLE') || s.includes('COMPLETO') || s.includes('ENTREGADA') || s.includes('CORRECTO')) {
      bg = 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-500/20';
    } else if (s.includes('ASIGNAD') || s.includes('PREPARACION') || s.includes('PROCESO') || s.includes('RUTA') || s.includes('TRANSITO')) {
      bg = 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-500/20';
    } else if (s.includes('PENDIENTE') || s.includes('STOCK BAJO') || s.includes('CONCILIACION') || s.includes('PREFACTURA')) {
      bg = 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-500/20';
    } else if (s.includes('EXHIBICION') || s.includes('FUNDICION')) {
      bg = 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400 border border-purple-500/20';
    } else if (s.includes('CANCEL') || s.includes('DEFECTO') || s.includes('ROT') || s.includes('BLOQUEAD')) {
      bg = 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-500/20';
    }

    return `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${bg}">${esc(status)}</span>`;
  }

  function toast(message, type = 'info') {
    const root = document.getElementById('toastRoot');
    if (!root) return;

    let borderCol = 'border-amber-500';
    let icon = '◈';
    if (type === 'success') { borderCol = 'border-emerald-500'; icon = '✓'; }
    if (type === 'error') { borderCol = 'border-rose-500'; icon = '⚠'; }

    const el = document.createElement('div');
    el.className = `transform transition-all duration-300 ease-out bg-slate-900 text-white px-4 py-3 rounded-xl shadow-2xl border-l-4 ${borderCol} flex items-center gap-3 text-sm min-w-[280px] max-w-md`;
    el.innerHTML = `
      <span class="text-base font-bold text-amber-400">${icon}</span>
      <div class="flex-1">${esc(message)}</div>
    `;

    root.appendChild(el);
    setTimeout(() => {
      el.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  function setButtonLoading(btn, isLoading, loadingText = 'Procesando...') {
    if (!btn) return;
    if (isLoading) {
      if (!btn.dataset.originalHtml) {
        btn.dataset.originalHtml = btn.innerHTML;
      }
      btn.disabled = true;
      btn.classList.add('opacity-80', 'cursor-not-allowed');
      btn.innerHTML = `
        <svg class="animate-spin -ml-1 mr-2 h-4 w-4 inline-block text-current" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <span>${esc(loadingText)}</span>
      `;
    } else {
      btn.disabled = false;
      btn.classList.remove('opacity-80', 'cursor-not-allowed');
      if (btn.dataset.originalHtml) {
        btn.innerHTML = btn.dataset.originalHtml;
        delete btn.dataset.originalHtml;
      }
    }
  }

  function showLoading(message = 'Cargando datos...') {
    let loader = document.getElementById('globalLoaderOverlay');
    if (!loader) {
      loader = document.createElement('div');
      loader.id = 'globalLoaderOverlay';
      loader.className = 'fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all duration-200';
      document.body.appendChild(loader);
    }
    loader.innerHTML = `
      <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 flex flex-col items-center gap-4 max-w-xs text-center animate-fade-in">
        <div class="w-12 h-12 rounded-full border-4 border-amber-500/20 border-t-amber-500 animate-spin flex items-center justify-center">
          <span class="text-xs font-bold text-amber-500">M</span>
        </div>
        <div>
          <h4 class="text-sm font-bold text-slate-900 dark:text-white">${esc(message)}</h4>
          <p class="text-xs text-slate-400 mt-1">Por favor espera un momento...</p>
        </div>
      </div>
    `;
    loader.classList.remove('hidden');
  }

  function hideLoading() {
    const loader = document.getElementById('globalLoaderOverlay');
    if (loader) {
      loader.classList.add('hidden');
    }
  }

  async function withLoading(message, asyncFn) {
    showLoading(message);
    try {
      const [res] = await Promise.all([
        Promise.resolve().then(asyncFn),
        new Promise(r => setTimeout(r, 320))
      ]);
      return res;
    } finally {
      hideLoading();
    }
  }

  function flashLoading(message = 'Actualizando vista...', ms = 280) {
    showLoading(message);
    return new Promise(resolve => {
      setTimeout(() => {
        hideLoading();
        resolve();
      }, ms);
    });
  }

  function paginate(items, page = 1, pageSize = 20) {
    const list = Array.isArray(items) ? items : [];
    const totalItems = list.length;
    const validPageSize = [20, 50, 100].includes(Number(pageSize)) ? Number(pageSize) : 20;
    const totalPages = Math.max(1, Math.ceil(totalItems / validPageSize));
    const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
    const startIdx = (currentPage - 1) * validPageSize;
    const endIdx = Math.min(startIdx + validPageSize, totalItems);
    const pageItems = list.slice(startIdx, endIdx);
    return {
      items: pageItems,
      totalItems,
      totalPages,
      currentPage,
      pageSize: validPageSize,
      startIdx,
      endIdx
    };
  }

  function renderPaginationControls({
    totalItems,
    currentPage = 1,
    pageSize = 20,
    totalPages = 1,
    startIdx = 0,
    endIdx = 0,
    onPageChange,
    onPageSizeChange,
    itemName = 'registros'
  }) {
    if (!totalItems || totalItems === 0) return '';
    const safeStart = totalItems === 0 ? 0 : startIdx + 1;
    const safeEnd = endIdx;

    return `
      <div class="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs">
        <div class="text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-3">
          <span>Mostrando <b>${safeStart} - ${safeEnd}</b> de <b>${totalItems}</b> ${esc(itemName)}</span>
          <div class="flex items-center gap-1.5 border-l border-slate-200 dark:border-slate-700 pl-3">
            <span class="text-[11px] text-slate-400">Mostrar:</span>
            <select
              onchange="${onPageSizeChange}(Number(this.value))"
              class="text-xs py-1 px-2 border border-slate-300 dark:border-slate-700 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer outline-none focus:border-amber-500"
            >
              <option value="20" ${pageSize === 20 ? 'selected' : ''}>20 por pág.</option>
              <option value="50" ${pageSize === 50 ? 'selected' : ''}>50 por pág.</option>
              <option value="100" ${pageSize === 100 ? 'selected' : ''}>100 por pág.</option>
            </select>
          </div>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            onclick="${onPageChange}(1)"
            ${currentPage === 1 ? 'disabled class="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed text-[11px]"' : 'class="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px]"'}
            title="Primera página"
          >
            ⇤
          </button>
          <button
            type="button"
            onclick="${onPageChange}(${currentPage - 1})"
            ${currentPage === 1 ? 'disabled class="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed"' : 'class="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"'}
          >
            ◀ Anterior
          </button>
          <span class="px-2.5 py-1 font-bold font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-xs shadow-sm">
            ${currentPage} / ${totalPages}
          </span>
          <button
            type="button"
            onclick="${onPageChange}(${currentPage + 1})"
            ${currentPage >= totalPages ? 'disabled class="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed"' : 'class="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"'}
          >
            Siguiente ▶
          </button>
          <button
            type="button"
            onclick="${onPageChange}(${totalPages})"
            ${currentPage >= totalPages ? 'disabled class="px-2 py-1 rounded border border-slate-200 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed text-[11px]"' : 'class="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px]"'}
            title="Última página"
          >
            ⇥
          </button>
        </div>
      </div>
    `;
  }

  function openModal(title, htmlContent, widthClass = 'max-w-2xl', onOpen = null) {
    const root = document.getElementById('modalRoot');
    if (!root) return;

    root.innerHTML = `
      <div class="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto animate-fade-in" onclick="if(event.target===this) MartelaUI.closeModal()">
        <div class="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 w-full ${widthClass} rounded-2xl shadow-2xl overflow-hidden max-h-[88vh] flex flex-col modal-enter">
          <div class="px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-900/50 shrink-0">
            <h3 class="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <span class="text-amber-500">◈</span>
              <span>${esc(title)}</span>
            </h3>
            <button type="button" onclick="MartelaUI.closeModal()" title="Cerrar (Esc)" class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition">✕</button>
          </div>
          <div class="p-5 overflow-y-auto flex-1">
            ${htmlContent}
          </div>
        </div>
      </div>
    `;

    if (typeof onOpen === 'function') {
      try { onOpen(); } catch (e) { console.error('Error en onOpen modal:', e); }
    }
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    if (root) root.innerHTML = '';
  }

  // Confirmación accesible e interactiva mediante Modal
  function confirmModal(title, message, confirmText = 'Confirmar', isDanger = false) {
    return new Promise((resolve) => {
      const btnClass = isDanger ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/30' : 'btn-gold';
      const icon = isDanger ? '⚠️' : '❓';
      const html = `
        <div class="space-y-4">
          <div class="flex items-start gap-4">
            <div class="w-12 h-12 rounded-2xl ${isDanger ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'} flex items-center justify-center text-2xl shrink-0">
              ${icon}
            </div>
            <div>
              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${esc(message)}</p>
              ${isDanger ? '<p class="text-xs text-rose-500 font-semibold mt-1">Esta acción no se puede deshacer.</p>' : ''}
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button type="button" id="confirmModalCancelBtn" class="btn btn-soft">Cancelar</button>
            <button type="button" id="confirmModalOkBtn" class="btn ${btnClass}">${esc(confirmText)}</button>
          </div>
        </div>
      `;
      openModal(title, html, 'max-w-md', () => {
        const cancelBtn = document.getElementById('confirmModalCancelBtn');
        const okBtn = document.getElementById('confirmModalOkBtn');
        if (cancelBtn) {
          cancelBtn.onclick = () => {
            closeModal();
            resolve(false);
          };
        }
        if (okBtn) {
          okBtn.onclick = () => {
            closeModal();
            resolve(true);
          };
        }
      });
    });
  }

  // Manejador global de la tecla Escape para cerrar modales
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const root = document.getElementById('modalRoot');
      if (root && root.innerHTML.trim() !== '') {
        closeModal();
      }
    }
  });

  // Canvas de firma digital
  let activeSignatureCanvas = null;
  let isSigning = false;
  let lastPos = null;

  function initSignatureCanvas(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    activeSignatureCanvas = canvas;

    const isDark = document.documentElement.classList.contains('dark');
    ctx.strokeStyle = isDark ? '#e2e8f0' : '#0f172a';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    function getCoords(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (canvas.width / rect.width),
        y: (clientY - rect.top) * (canvas.height / rect.height)
      };
    }

    canvas.onpointerdown = (e) => {
      e.preventDefault();
      isSigning = true;
      lastPos = getCoords(e);
    };

    canvas.onpointermove = (e) => {
      if (!isSigning) return;
      e.preventDefault();
      const pos = getCoords(e);
      ctx.beginPath();
      ctx.moveTo(lastPos.x, lastPos.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      lastPos = pos;
    };

    const stop = () => { isSigning = false; lastPos = null; };
    canvas.onpointerup = stop;
    canvas.onpointerleave = stop;
    canvas.onpointercancel = stop;
  }

  function clearSignature(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  function isCanvasSigned(canvasId) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return false;
    const ctx = canvas.getContext('2d');
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    return imgData.data.some((val, idx) => idx % 4 === 3 && val > 0);
  }

  function getCanvasDataURL(canvasId) {
    const canvas = document.getElementById(canvasId);
    return canvas ? canvas.toDataURL('image/png') : '';
  }

  // Descarga de archivos
  function downloadBlob(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 150);
  }

  // Exportar Excel mediante SheetJS
  function exportToExcel(rows, filename = 'martela-reporte.xlsx', sheetName = 'Datos') {
    if (!rows || rows.length === 0) {
      toast('No hay datos disponibles para exportar', 'error');
      return;
    }

    if (typeof XLSX !== 'undefined') {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      XLSX.writeFile(wb, filename);
      toast(`Excel generado: ${filename}`, 'success');
    } else {
      // Fallback CSV
      const headers = Object.keys(rows[0]);
      const csv = [
        headers.join(','),
        ...rows.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))
      ].join('\n');
      downloadBlob('\ufeff' + csv, filename.replace(/\.xlsx$/, '.csv'), 'text/csv;charset=utf-8');
      toast(`Reporte CSV exportado (SheetJS no detectado)`, 'info');
    }
  }

  // Conversor de número a letras en formato oficial CFDI SAT
  function numeroALetras(monto) {
    const unidades = ['', 'UN', 'DOS', 'TRES', 'CUATRO', 'CINCO', 'SEIS', 'SIETE', 'OCHO', 'NUEVE'];
    const decenas = ['', 'DIEZ', 'VEINTE', 'TREINTA', 'CUARENTA', 'CINCUENTA', 'SESENTA', 'SETENTA', 'OCHENTA', 'NOVENTA'];
    const dieces = ['DIEZ', 'ONCE', 'DOCE', 'TRECE', 'CATORCE', 'QUINCE', 'DIECISÉIS', 'DIECISIETE', 'DIECIOCHO', 'DIECINUEVE'];
    const centenas = ['', 'CIENTO', 'DOSCIENTOS', 'TRESCIENTOS', 'CUATROCIENTOS', 'QUINIENTOS', 'SEISCIENTOS', 'SETECIENTOS', 'OCHOCIENTOS', 'NOVECIENTOS'];

    const num = Math.floor(Number(monto) || 0);
    const centavos = Math.round((Number(monto) - num) * 100);
    const strCentavos = `${String(centavos).padStart(2, '0')}/100 M.N.`;

    if (num === 0) return `CERO PESOS ${strCentavos}`;

    function seccion(n) {
      if (n === 0) return '';
      if (n === 100) return 'CIEN ';
      let r = '';
      const c = Math.floor(n / 100);
      const d = Math.floor((n % 100) / 10);
      const u = n % 10;

      if (c > 0) r += centenas[c] + ' ';
      if (d === 1) {
        r += dieces[u] + ' ';
      } else if (d === 2 && u > 0) {
        r += 'VEINTI' + unidades[u] + ' ';
      } else {
        if (d > 0) r += decenas[d] + (u > 0 ? ' Y ' : ' ');
        if (u > 0) r += unidades[u] + ' ';
      }
      return r;
    }

    let millones = Math.floor(num / 1000000);
    let miles = Math.floor((num % 1000000) / 1000);
    let pesos = num % 1000;

    let res = '';
    if (millones > 0) {
      res += (millones === 1 ? 'UN MILLÓN ' : seccion(millones) + 'MILLONES ');
    }
    if (miles > 0) {
      res += (miles === 1 ? 'MIL ' : seccion(miles) + 'MIL ');
    }
    if (pesos > 0) {
      res += seccion(pesos);
    }

    const palabraPesos = num === 1 ? 'PESO' : 'PESOS';
    return (res + palabraPesos + ' ' + strCentavos).replace(/\s+/g, ' ').trim();
  }

  // Generador vectorial de QR Fiscal SAT
  function generateQRCodeSVG(text, size = 110) {
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash |= 0;
    }

    const grid = 23;
    const cellSize = size / grid;
    let rects = '';

    // Patrones de esquina fijos de QR (Finders)
    function addFinder(x0, y0) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          if (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
            rects += `<rect x="${(x0 + c) * cellSize}" y="${(y0 + r) * cellSize}" width="${cellSize}" height="${cellSize}" fill="#0f172a"/>`;
          }
        }
      }
    }

    addFinder(0, 0);
    addFinder(grid - 7, 0);
    addFinder(0, grid - 7);

    // Módulos internos pseudoaleatorios consistentes
    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const inFinder1 = r < 7 && c < 7;
        const inFinder2 = r < 7 && c >= grid - 7;
        const inFinder3 = r >= grid - 7 && c < 7;
        if (!inFinder1 && !inFinder2 && !inFinder3) {
          const bit = Math.abs((hash ^ (r * 31 + c * 17) ^ (r * c)) % 3) === 0;
          if (bit) {
            rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#0f172a"/>`;
          }
        }
      }
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" class="border border-slate-300 dark:border-slate-700 rounded bg-white p-1">
      <rect width="${size}" height="${size}" fill="#ffffff"/>
      ${rects}
    </svg>`;
  }

  /**
   * Imprime un formato oficial de MARTELA con logotipo, cabecera corporativa,
   * tabla limpia y bloques de firma usando un iframe aislado (sin menú ni fondo web).
   */
  function printMartelaDocument({
    title = 'Formato Operativo',
    subtitle = 'Documento Oficial de Control Interno',
    folio = '',
    meta = [],
    bodyHtml = '',
    signatures = ['Elaboró / Almacén', 'Revisó / Calidad', 'Autorizó / Gerencia']
  }) {
    const existing = document.getElementById('martelaPrintIframe');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'martelaPrintIframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const logoUrl = new URL('assets/brand/martela-symbol-gold.svg', window.location.href).href;
    const nowStr = new Date().toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

    const docHtml = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>MARTELA — ${esc(title)}</title>
  <style>
    @page { size: letter portrait; margin: 6mm 8mm; }
    * { box-sizing: border-box; }
    html { width: 100%; max-width: 100%; margin: 0; padding: 0; background: #ffffff; }
    body { width: 100%; max-width: 100%; overflow-x: hidden; font-family: 'Segoe UI', Arial, sans-serif; color: #0f172a; background: #ffffff; margin: 0; padding: 10mm 12mm; font-size: 9.2px; line-height: 1.35; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2.5px solid #b45309; padding-bottom: 8px; margin-bottom: 10px; }
    .brand { display: flex; align-items: center; gap: 10px; }
    .brand img { width: 38px; height: 38px; object-fit: contain; }
    .brand-name { font-size: 17px; font-weight: 900; letter-spacing: 0.14em; color: #0f172a; margin: 0; }
    .brand-name span { color: #d97706; }
    .brand-sub { font-size: 8px; text-transform: uppercase; letter-spacing: 0.12em; color: #64748b; font-weight: 700; margin-top: 2px; }
    .doc-box { text-align: right; max-width: 55%; }
    .doc-title { font-size: 11px; font-weight: 800; text-transform: uppercase; color: #0f172a; margin: 0; }
    .doc-sub { font-size: 8.5px; color: #475569; margin: 2px 0 0; }
    .doc-folio { display: inline-block; margin-top: 3px; padding: 2px 7px; background: #fef3c7; border: 1px solid #f59e0b; color: #92400e; font-family: monospace; font-weight: 800; border-radius: 4px; font-size: 9px; }
    .meta-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 6px; padding: 7px 9px; margin-bottom: 10px; }
    .meta-item label { display: block; font-size: 7.8px; text-transform: uppercase; color: #64748b; font-weight: 700; }
    .meta-item span { font-weight: 700; color: #0f172a; font-family: monospace; font-size: 9px; word-break: break-word; }
    table { width: 100%; table-layout: auto; border-collapse: collapse; margin-bottom: 12px; font-size: 7.8px; }
    th { background: #1e293b; color: #ffffff; text-transform: uppercase; font-size: 7.2px; letter-spacing: 0.02em; padding: 4.5px 3.5px; text-align: left; border: 1px solid #1e293b; }
    td { padding: 3.5px 3.5px; border: 1px solid #cbd5e1; vertical-align: middle; overflow-wrap: break-word; }
    tr:nth-child(even) td { background: #f8fafc; }
    tr { page-break-inside: avoid; }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .font-mono { font-family: monospace; }
    .font-bold { font-weight: 700; }
    .font-black { font-weight: 900; }
    .grid { display: grid; gap: 10px; }
    .grid-cols-2, .md\\:grid-cols-2, .sm\\:grid-cols-2 { grid-template-columns: repeat(2, 1fr); }
    .grid-cols-3, .md\\:grid-cols-3, .sm\\:grid-cols-3 { grid-template-columns: repeat(3, 1fr); }
    .grid-cols-4, .sm\\:grid-cols-4 { grid-template-columns: repeat(4, 1fr); }
    .flex { display: flex; }
    .justify-between { justify-content: space-between; }
    .items-center { align-items: center; }
    .gap-2 { gap: 8px; }
    .gap-3 { gap: 12px; }
    .p-3, .p-3\\.5 { padding: 10px; }
    .p-4, .p-5, .p-6 { padding: 12px; }
    .mb-2 { margin-bottom: 8px; }
    .mb-3, .mb-4 { margin-bottom: 12px; }
    .rounded-xl, .rounded-2xl, .rounded-lg { border-radius: 6px; }
    .border, .border-2 { border: 1px solid #cbd5e1; }
    .border-dashed { border-style: dashed; }
    .bg-slate-900, .bg-slate-950 { background: #f8fafc !important; color: #0f172a !important; border: 1px solid #cbd5e1; }
    .bg-slate-900 *, .bg-slate-950 * { color: #0f172a !important; }
    .bg-slate-50, .bg-slate-100, .bg-slate-800 { background: #f8fafc !important; color: #0f172a !important; }
    .hidden, .print\\:hidden { display: none !important; }
    img { max-width: 90px; max-height: 90px; object-fit: contain; }
    svg { max-width: 90px; max-height: 90px; }
    .signatures { display: grid; grid-template-columns: repeat(${Math.max(1, signatures.length)}, 1fr); gap: 24px; margin-top: 34px; page-break-inside: avoid; }
    .sig-box { text-align: center; }
    .sig-line { border-top: 1px solid #334155; padding-top: 5px; font-size: 10px; font-weight: 700; color: #334155; }
    .footer { margin-top: 18px; border-top: 1px solid #e2e8f0; padding-top: 6px; display: flex; justify-content: space-between; font-size: 9px; color: #64748b; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">
      <img src="${logoUrl}" alt="MARTELA" />
      <div>
        <div class="brand-name">MARTELA<span>.</span></div>
        <div class="brand-sub">Joyería Fina · Operaciones &amp; Logística B2B</div>
      </div>
    </div>
    <div class="doc-box">
      <div class="doc-title">${esc(title)}</div>
      <div class="doc-sub">${esc(subtitle)}</div>
      ${folio ? `<div class="doc-folio">${esc(folio)}</div>` : ''}
    </div>
  </div>

  ${meta.length ? `
    <div class="meta-grid">
      ${meta.map(m => `<div class="meta-item"><label>${esc(m.label)}</label><span>${esc(m.value)}</span></div>`).join('')}
    </div>
  ` : ''}

  ${bodyHtml}

  <div class="signatures">
    ${signatures.map(s => `<div class="sig-box"><div class="sig-line">${esc(s)}</div></div>`).join('')}
  </div>

  <div class="footer">
    <span>MARTELA, S.A. de C.V. · Proveedor Oficial N° 23833</span>
    <span>Impreso: ${esc(nowStr)}</span>
  </div>
</body>
</html>`;

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(docHtml);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }, 250);
  }

  function printCurrentModalAsMartela(
    title = 'Formato Oficial MARTELA',
    subtitle = 'Documento de Control Interno',
    folio = '',
    signatures = ['Elaboró / Bóveda', 'Custodia / Entrega', 'Recibió / Conformidad']
  ) {
    const modalRoot = document.getElementById('modalRoot');
    if (!modalRoot) return;
    const sourceEl = modalRoot.querySelector('.space-y-4') || modalRoot;
    const clone = sourceEl.cloneNode(true);

    // Eliminar botones y barras de acciones para que el PDF salga 100% limpio
    clone.querySelectorAll('button').forEach(btn => btn.remove());
    clone.querySelectorAll('.max-h-96, .max-h-80, .max-h-72, .max-h-64, .overflow-y-auto, .overflow-x-auto').forEach(el => {
      el.classList.remove('max-h-96', 'max-h-80', 'max-h-72', 'max-h-64', 'overflow-y-auto', 'overflow-x-auto');
      el.style.maxHeight = 'none';
      el.style.overflow = 'visible';
      el.style.width = '100%';
    });
    // Evitar doble membrete o doble bloque de firmas cuando el modal ya trae uno interno
    clone.querySelectorAll('.border-b-2.border-slate-900, .border-t.border-slate-300.text-center').forEach(el => {
      if (el.textContent.includes('MARTELA JOYERÍA FINA') || el.textContent.includes('Firma Bóveda') || el.textContent.includes('Entregado por Bóveda')) {
        el.remove();
      }
    });

    printMartelaDocument({
      title,
      subtitle,
      folio,
      bodyHtml: clone.innerHTML,
      signatures
    });
  }

  return {
    money,
    grams,
    esc,
    badge,
    toast,
    setButtonLoading,
    showLoading,
    hideLoading,
    withLoading,
    flashLoading,
    paginate,
    renderPaginationControls,
    openModal,
    closeModal,
    confirmModal,
    initSignatureCanvas,
    clearSignature,
    isCanvasSigned,
    getCanvasDataURL,
    downloadBlob,
    exportToExcel,
    numeroALetras,
    generateQRCodeSVG,
    printMartelaDocument,
    printCurrentModalAsMartela
  };
})();
