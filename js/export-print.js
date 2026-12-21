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
    const imgSrc = cleanUrl || './assets/brand/db-gestion-logo-horizontal.png';
    return `<img src="${D.escapeHtml(imgSrc)}" alt="DB Gestión" style="height:40px;width:auto;max-width:200px;object-fit:contain;" onerror="this.src='./assets/brand/db-gestion-logo-horizontal.png'" />`;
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

  function buildDocControlHeaderHtml(docControl, responsable, ahora) {
    const dc = docControl || {
      codigo: 'FOR-GC-001',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    };
    return `
      <div style="text-align:right;border:1px solid #E2DCEB;border-radius:6px;padding:4px 8px;background:#FBF9FE;font-size:8.5px;line-height:1.35;">
        <div style="font-weight:800;color:#5B2C91;">${D.escapeHtml(dc.codigo)} &bull; ${D.escapeHtml(dc.revision)}</div>
        <div style="color:#5F5B71;">Vigencia: ${D.escapeHtml(dc.vigencia)}</div>
        <div style="color:#1E1B2E;">Emitido: ${D.escapeHtml(ahora)}</div>
        <div style="color:#5F5B71;">Resp.: ${D.escapeHtml(responsable || 'Damalys Briceño')}</div>
      </div>
    `;
  }

  function printFichaReclamo(reclamo, responsable, logoUrl, docControl) {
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
    const evidencias = Array.isArray(reclamo.evidencias) ? reclamo.evidencias : [];
    const evHtml = evidencias.length
      ? evidencias
          .map(
            (ev) =>
              `&bull; ${D.escapeHtml(ev.name)} (${D.escapeHtml(D.formatDateTime(ev.uploaded_at))} — ${D.escapeHtml(ev.uploaded_by || 'Usuario')})`
          )
          .join('<br/>')
      : 'Sin evidencias adjuntas.';

    const anuladoBanner = reclamo.anulado
      ? `<div style="margin-bottom:8px;padding:6px 10px;border:1px solid #dc2626;background:#fef2f2;color:#991b1b;font-size:10px;font-weight:700;">REGISTRO ANULADO (${D.escapeHtml(D.formatDateTime(reclamo.anulado_en))} por ${D.escapeHtml(reclamo.anulado_por || 'Calidad')}): ${D.escapeHtml(reclamo.motivo_anulacion || 'Sin motivo')}</div>`
      : '';

    const html = `
      <div class="print-ficha-doc">
        <div class="print-header-bar">
          ${buildPrintLogoHtml(logoUrl)}
          <div style="text-align:center;">
            <div style="font-size:13px;font-weight:800;color:#5B2C91;">DB GESTIÓN · CONTROL DE RECLAMOS</div>
            <div style="font-size:11px;font-weight:700;color:#1E1B2E;">REPORTE DE RECLAMO ${D.escapeHtml(reclamo.id_caso)}${reclamo.anulado ? ' [ANULADO]' : ''}</div>
          </div>
          ${buildDocControlHeaderHtml(docControl, responsable, ahora)}
        </div>
        ${anuladoBanner}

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
            <span class="print-field-label">Producto</span>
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

        <div class="print-section-title">5. Análisis de Causa Raíz y CAPA (ISO 9001 Cláusula 10.2)</div>
        <div class="print-grid-2" style="margin-bottom:6px;">
          <div class="print-field">
            <span class="print-field-label">Causa Raíz</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.causa_raiz || 'No registrada')}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Acción Correctiva / Preventiva</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.accion_preventiva || 'No registrada')}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Responsable CAPA / Fecha Compromiso</span>
            <span class="print-field-value">${D.escapeHtml(reclamo.capa_responsable || '—')} &bull; ${D.escapeHtml(D.formatDate(reclamo.capa_fecha_compromiso))}</span>
          </div>
          <div class="print-field">
            <span class="print-field-label">Verificación de Eficacia</span>
            <span class="print-field-value">${reclamo.eficacia_verificada ? 'Eficacia Verificada' : 'Pendiente'} (${D.escapeHtml(D.formatDate(reclamo.eficacia_fecha))})${reclamo.eficacia_notas ? ' — ' + D.escapeHtml(reclamo.eficacia_notas) : ''}</span>
          </div>
        </div>

        <div class="print-section-title">6. Evidencias Adjuntas (${evidencias.length})</div>
        <div class="print-text-box" style="min-height:24px;">${evHtml}</div>

        <div class="print-section-title">7. Resolución Final</div>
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
        <div style="margin-top:12px;text-align:center;font-size:8px;color:#5F5B71;">
          &copy; 2026 DB Gestión — Damalys Briceño. Todos los derechos reservados.
        </div>
      </div>
    `;

    triggerPrint('portrait', html);
  }

  function printMatrizActual(reclamos, filterSummary, responsable, logoUrl, docControl) {
    const columns = [
      'ID Caso', 'Ingreso', 'Límite SLA', 'Cliente', 'Producto',
      'Lote', 'Cantidad', 'Categoría', 'Prioridad', 'Estado', 'Días', 'Resolución'
    ];
    const rows = (reclamos || []).map((r) => {
      const dias = D.calcDiasAbiertos(r.fecha_ingreso, r.estado, r.updated_at);
      return [
        r.id_caso + (r.anulado ? ' [ANULADO]' : ''),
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
      moduleTitle: 'DB GESTIÓN · MATRIZ DE GESTIÓN DE RECLAMOS',
      subtitle: `Filtros: ${filterSummary || 'Todos los casos'} | Total: ${rows.length}`,
      columns,
      rows,
      responsable,
      logoUrl,
      docControl,
      orientation: 'landscape'
    });
  }

  function printTableReport({ moduleTitle, subtitle, columns, rows, responsable, logoUrl, docControl, orientation }) {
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
          ${buildDocControlHeaderHtml(docControl, responsable, ahora)}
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
        <div style="margin-top:12px;text-align:center;font-size:8px;color:#5F5B71;">
          &copy; 2026 DB Gestión — Damalys Briceño. Todos los derechos reservados.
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
    exportGenericCSV({ filenamePrefix: 'DB_Gestion_Reclamos', headers, rows });
  }

  async function copyResumenTexto(reclamo) {
    if (!reclamo) return false;
    const dias = D.calcDiasAbiertos(reclamo.fecha_ingreso, reclamo.estado, reclamo.updated_at);
    const texto = [
      `*DB GESTIÓN · CASO ${reclamo.id_caso}*`,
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

  function printAuditTrailReport(entries, filterSummary, responsable, logoUrl, docControl) {
    const columns = ['Fecha / Hora', 'Usuario', 'Rol', 'Módulo', 'Registro', 'Acción', 'Motivo'];
    const rows = (entries || []).map((e) => [
      D.formatDateTime(e.created_at),
      e.usuario_nombre,
      (D.ROLES_DEFINICION[e.usuario_rol] && D.ROLES_DEFINICION[e.usuario_rol].label) || e.usuario_rol,
      e.modulo,
      e.codigo_registro || e.registro_id || '—',
      e.accion,
      e.motivo || '—'
    ]);
    printTableReport({
      moduleTitle: 'DB GESTIÓN · PISTA DE AUDITORÍA INMUTABLE (ALCOA+)',
      subtitle: `${filterSummary || 'Todos los eventos'} | Total: ${rows.length}`,
      columns,
      rows,
      responsable,
      logoUrl,
      docControl,
      orientation: 'landscape'
    });
  }

  return {
    printFichaReclamo,
    printMatrizActual,
    printTableReport,
    printAuditTrailReport,
    exportGenericCSV,
    exportCSV,
    copyResumenTexto
  };
})();
