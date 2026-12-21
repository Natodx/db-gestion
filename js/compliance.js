/**
 * Módulo de Cumplimiento ISO 9001:2015 + BPM / ALCOA+:
 * - Segregación de roles
 * - Bloqueo de registros cerrados / aprobados / anulados
 * - Control Documental (códigos, revisiones, vigencias)
 * - Widget reutilizable de Evidencias Adjuntas
 * - Módulo 5: Pista de Auditoría Inmutable (ALCOA+)
 */
window.GENIACARE_COMPLIANCE = (function () {
  const Store = window.GENIACARE_STORE;
  const UI = window.GENIACARE_UI;
  const D = window.GENIACARE_DEFAULTS;
  const Export = window.GENIACARE_EXPORT;

  const cState = {
    profile: {
      email: 'Damabrilu@gmail.com',
      nombre_completo: 'Damalys Briceño',
      rol: 'admin_calidad'
    },
    logoUrl: '',
    config: null,
    auditEntries: [],
    auditFilters: {
      search: '',
      modulo: '',
      accion: ''
    },
    auditInitialized: false
  };

  function setContext({ profile, logoUrl, config }) {
    if (profile) cState.profile = { ...cState.profile, ...profile };
    if (typeof logoUrl === 'string') cState.logoUrl = logoUrl;
    if (config) cState.config = config;
  }

  function getRole() {
    return (cState.profile && cState.profile.rol) || 'admin_calidad';
  }

  function getRoleMeta(rol) {
    const r = rol || getRole();
    return (D.ROLES_DEFINICION && D.ROLES_DEFINICION[r]) || D.ROLES_DEFINICION.analista_operador;
  }

  function canCreate(rol) {
    const r = rol || getRole();
    return r !== 'auditor_lectura';
  }

  function canEditOpen(rol) {
    const r = rol || getRole();
    return r !== 'auditor_lectura';
  }

  function canApproveOrReopen(rol) {
    const r = rol || getRole();
    return r === 'admin_calidad' || r === 'regente_aprobador';
  }

  function canVoid(rol) {
    const r = rol || getRole();
    return r === 'admin_calidad';
  }

  function canManageConfig(rol) {
    const r = rol || getRole();
    return r === 'admin_calidad';
  }

  function isRecordLocked(modulo, record) {
    if (!record) return false;
    if (record.anulado) return true;
    if (modulo === 'reclamos') {
      return D.isClosedState(record.estado);
    }
    if (modulo === 'rondas') {
      return record.estado === 'Cerrado';
    }
    if (modulo === 'calificacion') {
      return record.estado === 'Completado' || record.etapa_actual === 'Aprobado';
    }
    return false;
  }

  function getDocControl(config, key) {
    const defaults = (D.CONTROL_DOCUMENTAL_DEFAULT && D.CONTROL_DOCUMENTAL_DEFAULT[key]) || {
      titulo: 'Documento Controlado',
      codigo: 'FOR-GC-001',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    };
    const custom =
      config && config.control_documental && config.control_documental[key]
        ? config.control_documental[key]
        : {};
    return { ...defaults, ...custom };
  }

  function formatBytes(bytes) {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function renderEvidenciasWidget(containerEl, evidencias, opts) {
    if (!containerEl) return;
    const list = Array.isArray(evidencias) ? [...evidencias] : [];
    const locked = Boolean(opts && opts.locked);
    const readOnly = Boolean(opts && opts.readOnly);
    const modulo = (opts && opts.modulo) || 'general';
    const recordId = (opts && opts.recordId) || 'nuevo';
    const onChange = (opts && opts.onChange) || function () {};
    const canModify = !locked && !readOnly;

    const listHtml = list.length
      ? list
          .map(
            (ev, idx) => `
          <div class="flex items-center justify-between gap-2 bg-white border border-[#E2DCEB] rounded-lg px-2.5 py-2 text-xs">
            <div class="flex items-center gap-2 min-w-0">
              <i data-lucide="${(ev.type || '').includes('pdf') ? 'file-text' : 'image'}" class="w-4 h-4 text-[#5B2C91] shrink-0"></i>
              <div class="min-w-0">
                <div class="font-semibold text-[#1E1B2E] truncate">${D.escapeHtml(ev.name || 'Archivo')}</div>
                <div class="text-[10px] text-[#5F5B71]">${formatBytes(ev.size)} &bull; ${D.escapeHtml(D.formatDateTime(ev.uploaded_at))} &bull; ${D.escapeHtml(ev.uploaded_by || 'Usuario')}</div>
              </div>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button type="button" data-ev-view="${idx}" class="px-2 py-1 rounded border border-[#E2DCEB] text-[11px] font-semibold text-[#5B2C91] hover:bg-[#F4F0FA]">
                Ver
              </button>
              ${
                canModify
                  ? `<button type="button" data-ev-del="${idx}" title="Quitar evidencia" class="p-1 rounded text-[#5F5B71] hover:text-red-600 hover:bg-red-50">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>`
                  : ''
              }
            </div>
          </div>`
          )
          .join('')
      : `<div class="text-[11px] text-[#5F5B71] italic py-1">Sin evidencias adjuntas todavía.</div>`;

    containerEl.innerHTML = `
      <div class="bg-[#FBF9FE] border border-[#E2DCEB] rounded-xl p-3 space-y-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div class="text-xs font-bold text-[#5B2C91] flex items-center gap-1.5">
              <i data-lucide="paperclip" class="w-3.5 h-3.5"></i>
              Evidencias Adjuntas (${list.length})
            </div>
            <div class="text-[10px] text-[#5F5B71]">Fotos, certificados PDF o actas de respaldo (máx. 10 MB en Supabase / 1.5 MB en Demo).</div>
          </div>
          ${
            canModify
              ? `<label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg db-btn-secondary text-[11px] font-semibold cursor-pointer">
                  <i data-lucide="upload" class="w-3.5 h-3.5"></i>
                  <span>Adjuntar archivo</span>
                  <input type="file" data-ev-input="1" accept="image/*,.pdf" class="hidden" />
                </label>`
              : ''
          }
        </div>
        <div class="space-y-1.5">${listHtml}</div>
      </div>
    `;

    const fileInput = containerEl.querySelector('[data-ev-input]');
    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        try {
          UI.showToast('Subiendo evidencia...', 'info');
          const uploaded = await Store.uploadEvidencia(
            modulo,
            recordId,
            file,
            cState.profile.nombre_completo
          );
          list.push(uploaded);
          onChange(list);
          renderEvidenciasWidget(containerEl, list, opts);
          UI.showToast('Evidencia adjuntada correctamente.', 'success');
        } catch (err) {
          UI.showToast(err.message || 'No se pudo adjuntar la evidencia.', 'error');
        } finally {
          fileInput.value = '';
        }
      });
    }

    containerEl.querySelectorAll('[data-ev-view]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-ev-view'));
        const ev = list[idx];
        if (!ev) return;
        try {
          const url = await Store.getEvidenciaUrl(ev);
          if (!url) throw new Error('No se encontró la URL del archivo.');
          window.open(url, '_blank', 'noopener,noreferrer');
        } catch (err) {
          UI.showToast(err.message || 'Error abriendo evidencia.', 'error');
        }
      });
    });

    containerEl.querySelectorAll('[data-ev-del]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const idx = Number(btn.getAttribute('data-ev-del'));
        const ev = list[idx];
        if (!ev) return;
        await Store.deleteEvidenciaFile(ev);
        list.splice(idx, 1);
        onChange(list);
        renderEvidenciasWidget(containerEl, list, opts);
        UI.showToast('Evidencia retirada del registro.', 'info');
      });
    });

    UI.refreshIcons();
  }

  function setFormReadOnly(formEl, locked) {
    if (!formEl) return;
    formEl.querySelectorAll('input, select, textarea').forEach((el) => {
      if (el.type === 'hidden') return;
      if (el.hasAttribute('data-ev-input')) return;
      el.disabled = Boolean(locked);
      if (locked) {
        el.classList.add('bg-slate-50', 'text-[#5F5B71]');
      } else {
        el.classList.remove('bg-slate-50', 'text-[#5F5B71]');
      }
    });
    const submitBtn = formEl.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.classList.toggle('hidden', Boolean(locked));
    }
  }

  async function recordAudit({ modulo, registroId, codigoRegistro, accion, motivo, anterior, nuevo }) {
    return Store.logAudit({
      usuario_email: cState.profile.email,
      usuario_nombre: cState.profile.nombre_completo,
      usuario_rol: cState.profile.rol,
      modulo,
      registro_id: registroId,
      codigo_registro: codigoRegistro,
      accion,
      motivo,
      datos_anteriores: anterior || null,
      datos_nuevos: nuevo || null
    });
  }

  // ==========================================================================
  // MÓDULO 5: PISTA DE AUDITORÍA INMUTABLE (ALCOA+)
  // ==========================================================================
  function getFilteredAudit() {
    const q = cState.auditFilters.search.trim().toLowerCase();
    return cState.auditEntries.filter((e) => {
      if (q) {
        const hay = [
          e.usuario_nombre,
          e.usuario_email,
          e.codigo_registro,
          e.motivo,
          e.modulo,
          e.accion
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (cState.auditFilters.modulo && e.modulo !== cState.auditFilters.modulo) return false;
      if (cState.auditFilters.accion && e.accion !== cState.auditFilters.accion) return false;
      return true;
    });
  }

  function renderAuditTrail() {
    const tbody = document.getElementById('audit-tbody');
    if (!tbody) return;

    const total = cState.auditEntries.length;
    const edits = cState.auditEntries.filter((e) =>
      ['EDICION', 'REAPERTURA', 'CONFIGURACION'].includes(e.accion)
    ).length;
    const voids = cState.auditEntries.filter((e) => e.accion === 'ANULACION').length;

    const kTot = document.getElementById('aud-kpi-total');
    const kEdits = document.getElementById('aud-kpi-edits');
    const kVoids = document.getElementById('aud-kpi-voids');
    if (kTot) kTot.textContent = String(total);
    if (kEdits) kEdits.textContent = String(edits);
    if (kVoids) kVoids.textContent = String(voids);

    const rows = getFilteredAudit();
    const accBadge = (acc) => {
      if (acc === 'ANULACION') return 'bg-red-50 text-red-700 border border-red-200';
      if (acc === 'REAPERTURA') return 'bg-amber-50 text-amber-800 border border-amber-200';
      if (acc === 'CREACION') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      if (acc === 'CONFIGURACION') return 'bg-[#F4F0FA] text-[#5B2C91] border border-[#E2DCEB]';
      return 'bg-sky-50 text-sky-700 border border-sky-200';
    };

    tbody.innerHTML = rows.length
      ? rows
          .map((e) => {
            const rMeta = getRoleMeta(e.usuario_rol);
            return `
          <tr class="border-b border-[#E2DCEB]/70 hover:bg-[#F4F0FA]/30 transition">
            <td class="px-3.5 py-2.5 text-xs text-[#5F5B71] whitespace-nowrap tabular-nums">${D.escapeHtml(D.formatDateTime(e.created_at))}</td>
            <td class="px-3.5 py-2.5 text-xs">
              <div class="font-semibold text-[#1E1B2E]">${D.escapeHtml(e.usuario_nombre)}</div>
              <span class="inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded ${rMeta.badgeClass}">${D.escapeHtml(rMeta.label)}</span>
            </td>
            <td class="px-3.5 py-2.5 text-xs font-medium text-[#1E1B2E] uppercase">${D.escapeHtml(e.modulo)}</td>
            <td class="px-3.5 py-2.5 text-xs font-bold text-[#5B2C91]">${D.escapeHtml(e.codigo_registro || e.registro_id || '—')}</td>
            <td class="px-3.5 py-2.5">
              <span class="inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${accBadge(e.accion)}">${D.escapeHtml(e.accion)}</span>
            </td>
            <td class="px-3.5 py-2.5 text-xs text-[#1E1B2E] max-w-xs">${D.escapeHtml(e.motivo || '—')}</td>
          </tr>`;
          })
          .join('')
      : `<tr><td colspan="6" class="px-4 py-8 text-center text-xs text-[#5F5B71]">No hay eventos de auditoría registrados con los filtros actuales.</td></tr>`;
  }

  async function loadAuditTrail() {
    cState.auditEntries = await Store.fetchAuditTrail(300);
    renderAuditTrail();
  }

  function initAuditModule() {
    if (cState.auditInitialized) return;
    cState.auditInitialized = true;

    const elSearch = document.getElementById('aud-filter-search');
    const elMod = document.getElementById('aud-filter-modulo');
    const elAcc = document.getElementById('aud-filter-accion');
    const btnRefresh = document.getElementById('btn-aud-refresh');
    const btnCsv = document.getElementById('btn-aud-csv');
    const btnPrint = document.getElementById('btn-aud-print');

    if (elSearch) {
      elSearch.addEventListener('input', (e) => {
        cState.auditFilters.search = e.target.value;
        renderAuditTrail();
      });
    }
    if (elMod) {
      elMod.addEventListener('change', (e) => {
        cState.auditFilters.modulo = e.target.value;
        renderAuditTrail();
      });
    }
    if (elAcc) {
      elAcc.addEventListener('change', (e) => {
        cState.auditFilters.accion = e.target.value;
        renderAuditTrail();
      });
    }
    if (btnRefresh) {
      btnRefresh.addEventListener('click', async () => {
        await loadAuditTrail();
        UI.showToast('Pista de auditoría actualizada.', 'info');
      });
    }
    if (btnCsv) {
      btnCsv.addEventListener('click', () => {
        const rows = getFilteredAudit().map((e) => [
          D.formatDateTime(e.created_at),
          e.usuario_nombre,
          e.usuario_email,
          getRoleMeta(e.usuario_rol).label,
          e.modulo,
          e.codigo_registro || e.registro_id || '',
          e.accion,
          e.motivo || ''
        ]);
        Export.exportGenericCSV({
          filenamePrefix: 'DB_Gestion_Audit_Trail_ALCOA',
          headers: ['Fecha/Hora', 'Usuario', 'Correo', 'Rol', 'Módulo', 'Registro', 'Acción', 'Motivo'],
          rows
        });
        UI.showToast('Auditoría exportada a CSV.', 'success');
      });
    }
    if (btnPrint) {
      btnPrint.addEventListener('click', () => {
        const docControl = getDocControl(cState.config, 'audit_trail');
        Export.printAuditTrailReport(
          getFilteredAudit(),
          'Pista de Auditoría Inmutable (ALCOA+)',
          cState.profile.nombre_completo,
          cState.logoUrl,
          docControl
        );
      });
    }
  }

  return {
    setContext,
    getRole,
    getRoleMeta,
    canCreate,
    canEditOpen,
    canApproveOrReopen,
    canVoid,
    canManageConfig,
    isRecordLocked,
    getDocControl,
    renderEvidenciasWidget,
    setFormReadOnly,
    recordAudit,
    loadAuditTrail,
    renderAuditTrail,
    initAuditModule
  };
})();
