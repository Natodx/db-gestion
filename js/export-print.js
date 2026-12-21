/**
 * Impresión oficial (DB Gestión - Sección 7 Manual de Marca), exportación CSV y copiado.
 */
window.GENIACARE_EXPORT = (function () {
  const D = window.GENIACARE_DEFAULTS;

  function setDynamicPageOrientation(orientation) {
    let styleEl = document.getElementById('dynamic-print-page');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = 'dynamic-print-page';
      document.head.appendChild(styleEl);
    }
    const margin = orientation === 'landscape' ? '10mm' : '12mm';
    styleEl.textContent = `@page { size: letter ${orientation}; margin: ${margin}; }`;
  }

  function buildPrintLogoHtml(logoUrl) {
    const cleanUrl = (logoUrl || '').trim();
    const fallbackSvg = `
      <div style="display:flex;align-items:center;gap:10px;">
        <svg width="36" height="36" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M10 10H26C35 10 41 16 41 25C41 34 35 40 26 40H10V10Z" stroke="#5B2C91" stroke-width="5.5" stroke-linejoin="round"/>
          <path d="M28 24H44C51 24 55 28 55 34C55 38 52 41 48 42C53 43 56 46 56 51C56 56 51 59 44 59H28V24Z" stroke="#5B2C91" stroke-width="5.5" stroke-linejoin="round"/>
          <path d="M17 31L26 40L52 14" stroke="#8E54E9" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M44 14H52V22" stroke="#8E54E9" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
        <div>
          <div style="font-size:17px;font-weight:800;color:#1E1B2E;letter-spacing:-0.02em;line-height:1;">DB <span style="font-weight:500;color:#5B2C91;">GESTIÓN</span></div>
          <div style="font-size:8.5px;color:#5F5B71;font-weight:600;letter-spacing:0.12em;">CONTROL · CALIDAD · AMBIENTE</div>
        </div>
      </div>`;

    if (!cleanUrl) return fallbackSvg;

    return `
      <div style="display:flex;align-items:center;gap:10px;">
        <img src="${D.escapeHtml(cleanUrl)}" alt="DB Gestión" style="height:36px;max-width:160px;object-fit:contain;"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <div style="display:none;align-items:center;gap:10px;">${fallbackSvg}</div>
      </div>`;
  }

  function triggerPrint(orientation, htmlContent) {
    const printArea = document.getElementById('print-area');
    if (!printArea) return;
    setDynamicPageOrientation(orientation);
    printArea.innerHTML = htmlContent;

    const cleanup = () => {
      document.body.classList.remove('print-ficha', 'print-matriz');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);

    document.body.classList.add(orientation === 'landscape' ? 'print-matriz' : 'print-ficha');
    setTimeout(() => {
      window.print();
    }, 80);
  }

  function printFichaReclamo(reclamo, responsable, logoUrl) {
    if (!reclamo) return;
    const diasAbiertos = D.calcDiasAbiertos(
      reclamo.fecha_ingreso,
      reclamo.estado,
      reclamo.updated_at
    );
    const sla = D.getSlaStatus(reclamo.fecha_limite, reclamo.estado);
    const ahora = new Date().toLocaleString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const html = `
      <div class="print-ficha-doc">
        <div class="print-header-bar">
          ${buildPrintLogoHtml(logoUrl)}
          <div style="text-align:center;">
            <div style="font-size:13px;font-weight:800;color:#5B2C91;">DB RECLAMOS · GENIACARE</div>
            <div style="font-size:11px;font-weight:700;color:#1E1B2E;">REPORTE DE RECLAMO ${D.escapeHtml(reclamo.id_caso)}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:9px;color:#5F5B71;">Emitido: ${D.escapeHtml(ahora)}</div>
            <div style="font-size:9px;color:#5F5B71;">Resp.: ${D.escapeHtml(responsable || 'Damalys Briceño')}</div>
          </div>
        </div>

        <div class="print-section-title">1. Datos Generales del Caso</div>
        <div class="print-grid-2">
          <div class="print-field">
            <span class="print-field-label">ID de Caso</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.id_caso)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Estado / Prioridad</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.estado)} &bull; Prioridad ${D.escapeHtml(reclamo.prioridad)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Fecha de Ingreso</span>
            <span class="print-field-value">${D.escapeHtml(D.formatDateTime(reclamo.fecha_ingreso))} (${diasAbiertos} días abiertos)</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Fecha Límite (SLA)</span>
            <span class="print-field-value">${D.escapeHtml(D.formatDate(reclamo.fecha_limite))} (${D.escapeHtml(sla.label)})</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Canal de Ingreso</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.canal_ingreso)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Responsable de Gestión</span>
            <span class="print-field-value">${D.escapeHtml(responsable || 'Damalys Briceño')}</span>
          </div>
        </div>

        <div class="print-section-title">2. Información del Cliente y Producto (Trazabilidad)</div>
        <div class="print-grid-2">
          <div class="print-field">
            <span class="print-field-label">Cliente / Institución</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.cliente_nombre)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Contacto del Cliente</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.cliente_contacto || '—')}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Producto Geniacare</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.producto)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Categoría del Reclamo</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.categoria)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Número de Lote</span>
            <span class="print-field-value" style="font-weight:700;">${D.escapeHtml(reclamo.numero_lote)}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Vencimiento de Lote / Cantidad Afectada</span>
            <span class="print-field-value">${D.escapeHtml(D.formatDate(reclamo.fecha_vencimiento_lote))} &bull; ${D.escapeHtml(reclamo.cantidad_afectada || '—')}</span>
          </div>
        </div>

        <div class="print-section-title">3. Descripción del Reclamo</div>
        <div class="print-text-box">${D.escapeHtml(reclamo.descripcion_reclamo || 'Sin descripción registrada.')}</div>

        <div class="print-section-title">4. Notas Internas y Seguimiento</div>
        <div class="print-text-box">${D.escapeHtml(reclamo.notas_internas || 'Sin notas internas registradas.')}</div>

        <div class="print-section-title">5. Resolución Final</div>
        <div class="print-text-box" style="min-height:28px;"><strong>Dictamen / Acción:</strong> ${D.escapeHtml(reclamo.resolucion_final || 'Pendiente')}</div>

        <div class="print-signatures">
          <div class="print-sig-line">
            <strong>Revisado por</strong><br/>
            <span>${D.escapeHtml(responsable || 'Damalys Briceño')}</span>
          </div>
          <div class="print-sig-line">
            <strong>Control de Calidad / Planta</strong><br/>
            <span>Firma y Sello</span>
          </div>
          <div class="print-sig-line">
            <strong>Fecha</strong><br/>
            <span>____ / ____ / ________</span>
          </div>
        </div>
      </div>
    `;

    triggerPrint('portrait', html);
  }

  function printMatrizActual(reclamos, filterSummary, responsable, logoUrl) {
    const columns = [
      'ID Caso', 'Ingreso', 'Límite SLA', 'Cliente', 'Producto',
      'Lote', 'Cantidad', 'Categoría', 'Prioridad', 'Estado', 'Días', 'Resolución'
    ];
    const rows = (reclamos || []).map((r) => {
      const dias = D.calcDiasAbiertos(r.fecha_ingreso, r.estado, r.updated_at);
      return [
        r.id_caso,
        D.formatDate(r.fecha_ingreso),
        D.formatDate(r.fecha_limite),
        r.cliente_nombre,
        r.producto,
        r.numero_lote,
        r.cantidad_afectada || '—',
        r.categoria,
        r.prioridad,
        r.estado,
        `${dias}d`,
        r.resolucion_final || 'Pendiente'
      ];
    });
    printTableReport({
      moduleTitle: 'DB RECLAMOS · MATRIZ DE GESTIÓN DE RECLAMOS',
      subtitle: `Filtros: ${filterSummary || 'Todos los casos'} | Total: ${rows.length}`,
      columns,
      rows,
      responsable,
      logoUrl,
      orientation: 'landscape'
    });
  }

  function printTableReport({ moduleTitle, subtitle, columns, rows, responsable, logoUrl, orientation }) {
    const ahora = new Date().toLocaleString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const thHtml = (columns || []).map((c) => `<th>${D.escapeHtml(c)}</th>`).join('');
    const bodyHtml = (rows || []).length
      ? rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${D.escapeHtml(cell === null || cell === undefined || cell === '' ? '—' : cell)}</td>`).join('')}</tr>`
          )
          .join('')
      : `<tr><td colspan="${columns.length}" style="text-align:center;padding:14px;">Sin registros para mostrar.</td></tr>`;

    const html = `
      <div>
        <div class="print-header-bar">
          ${buildPrintLogoHtml(logoUrl)}
          <div style="text-align:center;">
            <div style="font-size:13px;font-weight:800;color:#5B2C91;">${D.escapeHtml(moduleTitle)}</div>
            <div style="font-size:9.5px;color:#5F5B71;">${D.escapeHtml(subtitle || '')}</div>
          </div>
          <div style="text-align:right;">
            <div style="font-size:9.5px;color:#1E1B2E;font-weight:600;">Resp.: ${D.escapeHtml(responsable || 'Damalys Briceño')}</div>
            <div style="font-size:9px;color:#5F5B71;">Emitido: ${D.escapeHtml(ahora)}</div>
          </div>
        </div>

        <table class="print-matriz-table">
          <thead><tr>${thHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
        </table>

        <div class="print-signatures" style="margin-top:26px;">
          <div class="print-sig-line">
            <strong>Elaborado / Revisado por</strong><br/>
            <span>${D.escapeHtml(responsable || 'Damalys Briceño')}</span>
          </div>
          <div class="print-sig-line">
            <strong>Dirección de Operaciones / Calidad</strong><br/>
            <span>Firma y Sello</span>
          </div>
          <div class="print-sig-line">
            <strong>Fecha de Emisión</strong><br/>
            <span>${D.escapeHtml(ahora)}</span>
          </div>
        </div>
      </div>
    `;

    triggerPrint(orientation || 'landscape', html);
  }

  function csvCell(value) {
    const str = value === null || value === undefined ? '' : String(value);
    return `"${str.replace(/"/g, '""')}"`;
  }

  function exportGenericCSV({ filenamePrefix, headers, rows }) {
    const lines = [headers.map(csvCell).join(',')];
    (rows || []).forEach((row) => {
      lines.push(row.map(csvCell).join(','));
    });

    const bom = '\uFEFF';
    const blob = new Blob([bom + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const today = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `${filenamePrefix || 'DB_Gestion'}_${today}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function exportCSV(reclamos) {
    const headers = [
      'ID Caso', 'Fecha Ingreso', 'Fecha Limite SLA', 'Dias Abiertos', 'Cliente',
      'Contacto Cliente', 'Canal Ingreso', 'Producto', 'Numero Lote',
      'Vencimiento Lote', 'Cantidad Afectada', 'Categoria', 'Prioridad',
      'Estado', 'Descripcion Reclamo', 'Notas Internas', 'Resolucion Final'
    ];
    const rows = (reclamos || []).map((r) => [
      r.id_caso,
      D.formatDateTime(r.fecha_ingreso),
      D.formatDate(r.fecha_limite),
      D.calcDiasAbiertos(r.fecha_ingreso, r.estado, r.updated_at),
      r.cliente_nombre,
      r.cliente_contacto || '',
      r.canal_ingreso,
      r.producto,
      r.numero_lote,
      D.formatDate(r.fecha_vencimiento_lote),
      r.cantidad_afectada || '',
      r.categoria,
      r.prioridad,
      r.estado,
      r.descripcion_reclamo || '',
      r.notas_internas || '',
      r.resolucion_final || ''
    ]);
    exportGenericCSV({ filenamePrefix: 'DB_Reclamos_Geniacare', headers, rows });
  }

  async function copyResumenTexto(reclamo) {
    if (!reclamo) return false;
    const dias = D.calcDiasAbiertos(reclamo.fecha_ingreso, reclamo.estado, reclamo.updated_at);
    const texto = [
      `*DB RECLAMOS · GENIACARE - CASO ${reclamo.id_caso}*`,
      `• *Cliente:* ${reclamo.cliente_nombre}${reclamo.cliente_contacto ? ` (${reclamo.cliente_contacto})` : ''}`,
      `• *Producto:* ${reclamo.producto} | *Lote:* ${reclamo.numero_lote}`,
      `• *Cantidad afectada:* ${reclamo.cantidad_afectada || 'No especificada'}`,
      `• *Categoría:* ${reclamo.categoria} | *Prioridad:* ${reclamo.prioridad}`,
      `• *Estado actual:* ${reclamo.estado} (${dias} días abiertos)`,
      `• *Fecha límite SLA:* ${D.formatDate(reclamo.fecha_limite)}`,
      `• *Descripción:* ${reclamo.descripcion_reclamo || '—'}`,
      `• *Resolución:* ${reclamo.resolucion_final || 'Pendiente'}`
    ].join('\n');

    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(texto);
        return true;
      } catch (_) {
        // Fallback abajo
      }
    }

    const ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  return {
    printFichaReclamo,
    printMatrizActual,
    printTableReport,
    exportGenericCSV,
    exportCSV,
    copyResumenTexto
  };
})();
