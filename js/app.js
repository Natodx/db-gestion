/**
 * Controlador principal de la Suite DB Gestión (4 módulos).
 */
(function () {
  const Store = window.GENIACARE_STORE;
  const UI = window.GENIACARE_UI;
  const D = window.GENIACARE_DEFAULTS;
  const Export = window.GENIACARE_EXPORT;
  const Modules = window.GENIACARE_MODULES;
  const Compliance = window.GENIACARE_COMPLIANCE;

  const MODULE_META = {
    reclamos: {
      title: 'DB Gestión | Matriz de Reclamos',
      subtitle: 'DB Reclamos · Control y Trazabilidad'
    },
    calificacion: {
      title: 'DB Gestión | Plan de Calificación 2027',
      subtitle: 'DB Calidad · Plan Maestro 2027'
    },
    calibracion: {
      title: 'DB Gestión | Calibración de Equipos',
      subtitle: 'DB Calidad · Metrología'
    },
    rondas: {
      title: 'DB Gestión | Rondas de Verificación BPM/BPD',
      subtitle: 'DB Calidad · Rondas BPM/BPD'
    },
    auditoria: {
      title: 'DB Gestión | Pista de Auditoría ALCOA+',
      subtitle: 'DB Calidad · Auditoría Inmutable'
    }
  };

  const state = {
    session: null,
    responsable: 'Damalys Briceño',
    profile: {
      email: 'Damabrilu@gmail.com',
      nombre_completo: 'Damalys Briceño',
      rol: 'admin_calidad'
    },
    activeModule: 'reclamos',
    reclamos: [],
    config: JSON.parse(JSON.stringify(D.DEFAULT_LISTS)),
    draftConfig: null,
    viewMode: 'matriz', // 'matriz' | 'kanban'
    filters: {
      search: '',
      estado: '',
      prioridad: '',
      categoria: '',
      producto: '',
      quick: '',
      lot: '',
      showAnulados: false
    },
    sortBy: 'fecha_desc',
    pendingDeleteId: null,
    pendingConfirmHandler: null,
    modalEvidencias: []
  };

  function getLogoUrl() {
    const cfgLogo =
      (state.config && state.config.branding && state.config.branding.logoUrl) || '';
    const globalLogo = (window.GENIACARE_CONFIG && window.GENIACARE_CONFIG.LOGO_URL) || '';
    return (cfgLogo || globalLogo || '').trim();
  }

  function renderAllLogos() {
    const logoUrl = getLogoUrl();
    const meta = MODULE_META[state.activeModule] || MODULE_META.reclamos;
    UI.renderLogo(document.getElementById('login-logo'), logoUrl, false, 'CONTROL · CALIDAD · AMBIENTE');
    UI.renderLogo(document.getElementById('navbar-logo'), logoUrl, true, meta.subtitle);
  }

  function switchModule(modKey) {
    if (!MODULE_META[modKey]) return;
    state.activeModule = modKey;
    document.title = MODULE_META[modKey].title;
    renderAllLogos();

    ['reclamos', 'calificacion', 'calibracion', 'rondas', 'auditoria'].forEach((key) => {
      const sec = document.getElementById(`module-${key}`);
      const btn = document.querySelector(`[data-nav-module="${key}"]`);
      if (sec) sec.classList.toggle('hidden', key !== modKey);
      if (btn) {
        if (key === modKey) {
          btn.className =
            'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#5B2C91] text-white shadow-xs transition whitespace-nowrap';
        } else {
          btn.className =
            'inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold text-[#5F5B71] hover:text-[#5B2C91] hover:bg-[#F4F0FA] transition whitespace-nowrap';
        }
      }
    });
    if (modKey === 'auditoria' && Compliance) {
      Compliance.initAuditModule();
      Compliance.loadAuditTrail();
    }
    UI.refreshIcons();
  }

  function syncFilterDropdowns() {
    UI.populateSelectOptions(
      document.getElementById('filter-estado'),
      D.ESTADOS.map((e) => e.value),
      state.filters.estado,
      'Todos los estados'
    );
    UI.populateSelectOptions(
      document.getElementById('filter-prioridad'),
      D.PRIORIDADES.map((p) => p.value),
      state.filters.prioridad,
      'Todas las prioridades'
    );
    UI.populateSelectOptions(
      document.getElementById('filter-categoria'),
      state.config.categorias,
      state.filters.categoria,
      'Todas las categorías'
    );
    UI.populateSelectOptions(
      document.getElementById('filter-producto'),
      state.config.productos,
      state.filters.producto,
      'Todos los productos'
    );
  }

  function getFilteredReclamos() {
    const q = state.filters.search.trim().toLowerCase();
    let list = state.reclamos.filter((r) => {
      if (!state.filters.showAnulados && r.anulado) return false;
      if (q) {
        const hay = [r.id_caso, r.cliente_nombre, r.numero_lote, r.producto]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (state.filters.estado && r.estado !== state.filters.estado) return false;
      if (state.filters.prioridad && r.prioridad !== state.filters.prioridad) return false;
      if (state.filters.categoria && r.categoria !== state.filters.categoria) return false;
      if (state.filters.producto && r.producto !== state.filters.producto) return false;
      if (state.filters.lot && (r.numero_lote || '').trim().toUpperCase() !== state.filters.lot) {
        return false;
      }
      if (state.filters.quick === 'open' && D.isClosedState(r.estado)) return false;
      if (
        state.filters.quick === 'urgent' &&
        (D.isClosedState(r.estado) || !D.getSlaStatus(r.fecha_limite, r.estado).isUrgent)
      ) {
        return false;
      }
      if (state.filters.quick === 'quality' && r.estado !== 'Esperando Planta/Calidad') {
        return false;
      }
      return true;
    });

    list.sort((a, b) => {
      switch (state.sortBy) {
        case 'fecha_asc':
          return new Date(a.fecha_ingreso) - new Date(b.fecha_ingreso);
        case 'dias_desc':
          return (
            D.calcDiasAbiertos(b.fecha_ingreso, b.estado, b.updated_at) -
            D.calcDiasAbiertos(a.fecha_ingreso, a.estado, a.updated_at)
          );
        case 'prioridad_desc':
          return (
            D.getPrioridadMeta(b.prioridad).weight - D.getPrioridadMeta(a.prioridad).weight
          );
        case 'sla_asc':
          return (a.fecha_limite || '9999-12-31').localeCompare(b.fecha_limite || '9999-12-31');
        case 'fecha_desc':
        default:
          return new Date(b.fecha_ingreso) - new Date(a.fecha_ingreso);
      }
    });

    return list;
  }

  function getFilterSummaryText() {
    const parts = [];
    if (state.filters.search) parts.push(`Búsqueda: "${state.filters.search}"`);
    if (state.filters.estado) parts.push(`Estado: ${state.filters.estado}`);
    if (state.filters.prioridad) parts.push(`Prioridad: ${state.filters.prioridad}`);
    if (state.filters.categoria) parts.push(`Categoría: ${state.filters.categoria}`);
    if (state.filters.producto) parts.push(`Producto: ${state.filters.producto}`);
    if (state.filters.lot) parts.push(`Lote: ${state.filters.lot}`);
    if (state.filters.quick === 'urgent') parts.push('Vencen hoy / Atrasados');
    if (state.filters.quick === 'open') parts.push('Solo abiertos');
    if (state.filters.quick === 'quality') parts.push('Esperando Planta/Calidad');
    return parts.length ? parts.join(' | ') : 'Todos los casos';
  }

  function renderWorkspace() {
    const activeReclamos = state.reclamos.filter((r) => !r.anulado);
    const repeatedLots = UI.renderDashboard(
      activeReclamos,
      state.filters.quick,
      state.filters.lot
    );
    const filtered = getFilteredReclamos();

    const countEl = document.getElementById('results-counter');
    if (countEl) {
      countEl.textContent = `Mostrando ${filtered.length} de ${state.reclamos.length} reclamos`;
    }

    if (state.viewMode === 'kanban') {
      UI.renderKanban(filtered, repeatedLots);
    } else {
      UI.renderMatriz(filtered, repeatedLots);
    }

    const btnMatriz = document.getElementById('btn-view-matriz');
    const btnKanban = document.getElementById('btn-view-kanban');
    if (btnMatriz && btnKanban) {
      const activeCls = 'bg-[#5B2C91] text-white shadow-xs';
      const idleCls = 'text-[#5F5B71] hover:text-[#1E1B2E] hover:bg-white';
      btnMatriz.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        state.viewMode === 'matriz' ? activeCls : idleCls
      }`;
      btnKanban.className = `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
        state.viewMode === 'kanban' ? activeCls : idleCls
      }`;
    }
  }

  function renderRoleBadgeAndPermissions() {
    const roleMeta = Compliance.getRoleMeta(state.profile.rol);
    const roleBadge = document.getElementById('user-role-badge');
    if (roleBadge) {
      roleBadge.textContent = roleMeta.label;
      roleBadge.className = `text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${roleMeta.badgeClass}`;
      roleBadge.title = roleMeta.description;
    }
    const btnNew = document.getElementById('btn-new-reclamo');
    if (btnNew) btnNew.classList.toggle('hidden', !Compliance.canCreate());
    const btnCfg = document.getElementById('btn-open-config');
    if (btnCfg) btnCfg.classList.toggle('hidden', !Compliance.canManageConfig());
  }

  async function loadAppData() {
    const [config, reclamos] = await Promise.all([
      Store.fetchConfig(),
      Store.fetchReclamos()
    ]);
    state.config = config;
    state.reclamos = reclamos;
    renderAllLogos();
    renderRoleBadgeAndPermissions();
    syncFilterDropdowns();
    renderWorkspace();

    if (Compliance) {
      Compliance.setContext({
        profile: state.profile,
        logoUrl: getLogoUrl(),
        config: state.config
      });
      Compliance.initAuditModule();
    }

    if (Modules) {
      Modules.setContext({
        responsable: state.responsable,
        profile: state.profile,
        logoUrl: getLogoUrl(),
        config: state.config
      });
      await Modules.loadAll();
    }
  }

  function showLoginView() {
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');

    const demoBtn = document.getElementById('btn-demo-login');
    const modeNotice = document.getElementById('login-mode-notice');
    if (Store.isDemoMode()) {
      demoBtn.classList.remove('hidden');
      modeNotice.textContent =
        'Modo Demo activo (almacenamiento local). Puedes entrar directamente o configurar Supabase en config.js.';
    } else {
      demoBtn.classList.add('hidden');
      modeNotice.textContent = 'Conectado a Supabase. Inicia sesión con tu correo y contraseña.';
    }
    renderAllLogos();
    UI.refreshIcons();
  }

  async function showAppView(session) {
    state.session = session;
    state.responsable = Store.getDisplayNameFromSession(session);
    state.profile = await Store.fetchCurrentProfile(session);
    if (Compliance) Compliance.setContext({ profile: state.profile });

    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app-view').classList.remove('hidden');
    document.getElementById('user-greeting').textContent = `Bienvenida, ${state.responsable}`;

    const badge = document.getElementById('mode-badge');
    if (Store.isDemoMode()) {
      badge.textContent = 'Modo Demo Local';
      badge.className =
        'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200';
    } else {
      badge.textContent = 'Supabase Online';
      badge.className =
        'text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200';
    }

    await loadAppData();
    switchModule(state.activeModule);
  }

  function openReasonConfirm({ title, text, confirmLabel, confirmColorClass, onConfirm }) {
    state.pendingConfirmHandler = onConfirm;
    document.getElementById('confirm-modal-title').textContent = title || 'Confirmar acción (ALCOA+)';
    document.getElementById('confirm-delete-text').textContent = text || '';
    const yesBtn = document.getElementById('btn-confirm-yes');
    yesBtn.textContent = confirmLabel || 'Confirmar';
    yesBtn.className = `px-4 py-2 rounded-lg text-white text-xs font-semibold ${confirmColorClass || 'bg-red-600 hover:bg-red-700'}`;
    document.getElementById('confirm-reason-input').value = '';
    document.getElementById('confirm-modal').classList.remove('hidden');
  }

  function openConfirmDelete(id) {
    const rec = state.reclamos.find((r) => r.id === id);
    if (!rec) return;
    if (!Compliance.canVoid()) {
      UI.showToast('Solo Calidad / Admin puede anular registros.', 'error');
      return;
    }
    state.pendingDeleteId = id;
    openReasonConfirm({
      title: 'Anular Reclamo (ALCOA+)',
      text: `El reclamo ${rec.id_caso} (${rec.cliente_nombre}) no se borrará físicamente: quedará marcado como ANULADO en la pista de auditoría.`,
      confirmLabel: 'Sí, anular reclamo',
      confirmColorClass: 'bg-red-600 hover:bg-red-700',
      onConfirm: async (motivo) => {
        await Store.voidRow('reclamos', rec.id, {
          motivo,
          anulado_por: state.profile.nombre_completo
        });
        await Compliance.recordAudit({
          modulo: 'reclamos',
          registroId: rec.id,
          codigoRegistro: rec.id_caso,
          accion: 'ANULACION',
          motivo,
          anterior: rec
        });
        UI.closeReclamoModal();
        state.reclamos = await Store.fetchReclamos();
        renderWorkspace();
        UI.showToast(`Reclamo ${rec.id_caso} anulado.`, 'info');
      }
    });
  }

  function closeConfirmDelete() {
    state.pendingDeleteId = null;
    state.pendingConfirmHandler = null;
    if (Modules) Modules.clearPendingDelete();
    document.getElementById('confirm-modal').classList.add('hidden');
  }

  function openReclamoDetail(rec, nextSuggestedId) {
    const isEdit = Boolean(rec && rec.id);
    UI.openReclamoModal(rec, state.config, nextSuggestedId);
    state.modalEvidencias = isEdit && Array.isArray(rec.evidencias) ? [...rec.evidencias] : [];

    const locked = isEdit && Compliance.isRecordLocked('reclamos', rec);
    const readOnly = locked || !Compliance.canEditOpen();

    const banner = document.getElementById('rec-locked-banner');
    const bannerTxt = document.getElementById('rec-locked-text');
    const reopenBtn = document.getElementById('btn-rec-reopen');
    const deleteBtn = document.getElementById('btn-modal-delete');

    if (banner) banner.classList.toggle('hidden', !locked);
    if (bannerTxt && isEdit) {
      bannerTxt.textContent = rec.anulado
        ? `Registro ANULADO (${rec.motivo_anulacion || 'Sin motivo'}). Solo lectura.`
        : `Caso "${rec.estado}": bloqueado por cumplimiento BPM (ALCOA+).`;
    }
    if (reopenBtn) {
      reopenBtn.classList.toggle(
        'hidden',
        !(locked && !rec.anulado && Compliance.canApproveOrReopen())
      );
    }
    if (deleteBtn) {
      deleteBtn.classList.toggle(
        'hidden',
        !isEdit || Boolean(rec.anulado) || !Compliance.canVoid()
      );
    }

    Compliance.setFormReadOnly(document.getElementById('reclamo-form'), readOnly);
    Compliance.renderEvidenciasWidget(
      document.getElementById('rec-evidencias-box'),
      state.modalEvidencias,
      {
        locked,
        readOnly: !Compliance.canEditOpen(),
        modulo: 'reclamos',
        recordId: isEdit ? rec.id : 'nuevo',
        onChange: (list) => {
          state.modalEvidencias = list;
        }
      }
    );
  }

  async function handleReclamoFormSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('f-id').value.trim();
    const cantVal = document.getElementById('f-cantidad-valor').value.trim();
    const cantUni = document.getElementById('f-cantidad-unidad').value;
    const fechaIngInput = document.getElementById('f-fecha-ingreso').value;

    const payload = {
      id_caso: document.getElementById('f-id-caso').value.trim(),
      fecha_ingreso: fechaIngInput ? new Date(fechaIngInput).toISOString() : new Date().toISOString(),
      fecha_limite: document.getElementById('f-fecha-limite').value || null,
      cliente_nombre: document.getElementById('f-cliente-nombre').value.trim(),
      cliente_contacto: document.getElementById('f-cliente-contacto').value.trim(),
      canal_ingreso: document.getElementById('f-canal').value,
      producto: document.getElementById('f-producto').value,
      numero_lote: document.getElementById('f-numero-lote').value.trim(),
      fecha_vencimiento_lote: document.getElementById('f-fecha-vencimiento').value || null,
      cantidad_afectada: cantVal ? `${cantVal} ${cantUni}` : '',
      categoria: document.getElementById('f-categoria').value,
      prioridad: document.getElementById('f-prioridad').value,
      estado: document.getElementById('f-estado').value,
      descripcion_reclamo: document.getElementById('f-descripcion').value.trim(),
      notas_internas: document.getElementById('f-notas').value.trim(),
      resolucion_final: document.getElementById('f-resolucion').value,
      causa_raiz: document.getElementById('f-causa-raiz').value.trim(),
      accion_preventiva: document.getElementById('f-accion-preventiva').value.trim(),
      capa_responsable: document.getElementById('f-capa-responsable').value.trim(),
      capa_fecha_compromiso: document.getElementById('f-capa-fecha').value || null,
      eficacia_fecha: document.getElementById('f-eficacia-fecha').value || null,
      eficacia_verificada: document.getElementById('f-eficacia-verificada').checked,
      eficacia_notas: document.getElementById('f-eficacia-notas').value.trim(),
      evidencias: state.modalEvidencias
    };

    if (
      payload.estado === 'Cerrado' &&
      ['Crítica', 'Alta'].includes(payload.prioridad) &&
      !payload.causa_raiz
    ) {
      UI.showToast(
        'Para cerrar un reclamo Crítico o Alto debes registrar la Causa Raíz (ISO 9001).',
        'error'
      );
      return;
    }

    const motivoCambio = (document.getElementById('f-motivo-cambio').value || '').trim();

    try {
      if (id) {
        const oldRec = state.reclamos.find((r) => r.id === id) || null;
        await Store.updateReclamo(id, payload);
        await Compliance.recordAudit({
          modulo: 'reclamos',
          registroId: id,
          codigoRegistro: payload.id_caso,
          accion: 'EDICION',
          motivo: motivoCambio || 'Actualización de reclamo',
          anterior: oldRec,
          nuevo: payload
        });
        UI.showToast(`Reclamo ${payload.id_caso} actualizado.`, 'success');
      } else {
        const created = await Store.createReclamo(payload);
        await Compliance.recordAudit({
          modulo: 'reclamos',
          registroId: created.id,
          codigoRegistro: created.id_caso,
          accion: 'CREACION',
          motivo: 'Registro inicial de reclamo',
          nuevo: created
        });
        UI.showToast(`Reclamo ${created.id_caso} registrado.`, 'success');
      }
      UI.closeReclamoModal();
      state.reclamos = await Store.fetchReclamos();
      renderWorkspace();
    } catch (err) {
      UI.showToast(err.message || 'Error al guardar el reclamo.', 'error');
    }
  }

  async function handleStatusChange(id, newEstado) {
    const rec = state.reclamos.find((r) => r.id === id);
    if (!rec) return;
    if (!Compliance.canEditOpen() || Compliance.isRecordLocked('reclamos', rec)) {
      UI.showToast('Registro bloqueado o sin permisos para modificar estado.', 'error');
      renderWorkspace();
      return;
    }
    if (newEstado === 'Cerrado' && ['Crítica', 'Alta'].includes(rec.prioridad) && !rec.causa_raiz) {
      UI.showToast('Registra la Causa Raíz antes de cerrar un reclamo Crítico/Alto.', 'error');
      renderWorkspace();
      return;
    }
    try {
      const oldEstado = rec.estado;
      await Store.updateReclamo(id, { estado: newEstado });
      await Compliance.recordAudit({
        modulo: 'reclamos',
        registroId: id,
        codigoRegistro: rec.id_caso,
        accion: 'EDICION',
        motivo: `Cambio de estado en tablero: ${oldEstado} -> ${newEstado}`,
        anterior: { estado: oldEstado },
        nuevo: { estado: newEstado }
      });
      rec.estado = newEstado;
      rec.updated_at = new Date().toISOString();
      renderWorkspace();
      UI.showToast(`Estado actualizado a "${newEstado}".`, 'info');
    } catch (err) {
      UI.showToast(err.message || 'No se pudo actualizar el estado.', 'error');
    }
  }

  function bindEvents() {
    // Navegación entre los 4 módulos
    document.querySelectorAll('[data-nav-module]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchModule(btn.getAttribute('data-nav-module'));
      });
    });

    // Login
    document.getElementById('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('login-error');
      errBox.classList.add('hidden');
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      try {
        const session = await Store.signIn(email, password);
        await showAppView(session);
      } catch (err) {
        errBox.textContent = err.message || 'Credenciales incorrectas.';
        errBox.classList.remove('hidden');
      }
    });

    document.getElementById('btn-demo-login').addEventListener('click', async () => {
      const session = await Store.signInDemo();
      await showAppView(session);
    });

    document.getElementById('btn-logout').addEventListener('click', async () => {
      await Store.signOut();
      state.session = null;
      showLoginView();
    });

    // KPIs clicables Reclamos
    document.getElementById('kpi-card-open').addEventListener('click', () => {
      state.filters.quick = state.filters.quick === 'open' ? '' : 'open';
      renderWorkspace();
    });
    document.getElementById('kpi-card-urgent').addEventListener('click', () => {
      state.filters.quick = state.filters.quick === 'urgent' ? '' : 'urgent';
      renderWorkspace();
    });
    document.getElementById('kpi-card-quality').addEventListener('click', () => {
      state.filters.quick = state.filters.quick === 'quality' ? '' : 'quality';
      renderWorkspace();
    });

    // Alerta de lote
    document.getElementById('lote-alert-pills').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-lot-filter]');
      if (!btn) return;
      const lot = btn.getAttribute('data-lot-filter');
      state.filters.lot = state.filters.lot === lot ? '' : lot;
      renderWorkspace();
    });

    // Filtros y orden Reclamos
    document.getElementById('filter-search').addEventListener('input', (e) => {
      state.filters.search = e.target.value;
      renderWorkspace();
    });
    document.getElementById('filter-estado').addEventListener('change', (e) => {
      state.filters.estado = e.target.value;
      renderWorkspace();
    });
    document.getElementById('filter-prioridad').addEventListener('change', (e) => {
      state.filters.prioridad = e.target.value;
      renderWorkspace();
    });
    document.getElementById('filter-categoria').addEventListener('change', (e) => {
      state.filters.categoria = e.target.value;
      renderWorkspace();
    });
    document.getElementById('filter-producto').addEventListener('change', (e) => {
      state.filters.producto = e.target.value;
      renderWorkspace();
    });
    document.getElementById('filter-sort').addEventListener('change', (e) => {
      state.sortBy = e.target.value;
      renderWorkspace();
    });
    const elShowAnulados = document.getElementById('filter-show-anulados');
    if (elShowAnulados) {
      elShowAnulados.addEventListener('change', (e) => {
        state.filters.showAnulados = e.target.checked;
        renderWorkspace();
      });
    }
    document.getElementById('btn-clear-filters').addEventListener('click', () => {
      state.filters = {
        search: '',
        estado: '',
        prioridad: '',
        categoria: '',
        producto: '',
        quick: '',
        lot: '',
        showAnulados: false
      };
      document.getElementById('filter-search').value = '';
      if (elShowAnulados) elShowAnulados.checked = false;
      syncFilterDropdowns();
      renderWorkspace();
    });

    // Cambio de vista Matriz / Kanban
    document.getElementById('btn-view-matriz').addEventListener('click', () => {
      state.viewMode = 'matriz';
      renderWorkspace();
    });
    document.getElementById('btn-view-kanban').addEventListener('click', () => {
      state.viewMode = 'kanban';
      renderWorkspace();
    });

    // Acciones principales Reclamos
    document.getElementById('btn-new-reclamo').addEventListener('click', () => {
      if (!Compliance.canCreate()) {
        UI.showToast('Tu rol es de solo lectura.', 'error');
        return;
      }
      const nextId = Store.generateNextCaseId(state.reclamos);
      openReclamoDetail(null, nextId);
    });

    document.getElementById('btn-export-csv').addEventListener('click', () => {
      Export.exportCSV(getFilteredReclamos());
      UI.showToast('Archivo CSV descargado.', 'success');
    });

    document.getElementById('btn-print-matriz').addEventListener('click', () => {
      Export.printMatrizActual(
        getFilteredReclamos(),
        getFilterSummaryText(),
        state.responsable,
        getLogoUrl(),
        Compliance.getDocControl(state.config, 'matriz_reclamos')
      );
    });

    // Workspace delegación (Matriz y Kanban)
    const ws = document.getElementById('workspace-container');
    ws.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');
      const rec = state.reclamos.find((r) => r.id === id);
      if (!rec) return;

      if (action === 'edit') {
        openReclamoDetail(rec);
      } else if (action === 'delete') {
        openConfirmDelete(id);
      } else if (action === 'print') {
        Export.printFichaReclamo(
          rec,
          state.responsable,
          getLogoUrl(),
          Compliance.getDocControl(state.config, 'ficha_reclamo')
        );
      } else if (action === 'copy') {
        const ok = await Export.copyResumenTexto(rec);
        UI.showToast(
          ok ? 'Resumen copiado al portapapeles.' : 'No se pudo copiar automáticamente.',
          ok ? 'success' : 'error'
        );
      }
    });

    ws.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-kanban-status]');
      if (!sel) return;
      const id = sel.getAttribute('data-kanban-status');
      handleStatusChange(id, sel.value);
    });

    // Drag & Drop en Kanban
    let draggedId = null;
    ws.addEventListener('dragstart', (e) => {
      const card = e.target.closest('.kanban-card');
      if (!card) return;
      draggedId = card.getAttribute('data-card-id');
      card.classList.add('dragging');
    });
    ws.addEventListener('dragend', (e) => {
      const card = e.target.closest('.kanban-card');
      if (card) card.classList.remove('dragging');
      ws.querySelectorAll('.kanban-column').forEach((c) => c.classList.remove('drag-over'));
    });
    ws.addEventListener('dragover', (e) => {
      const col = e.target.closest('.kanban-column');
      if (!col) return;
      e.preventDefault();
      col.classList.add('drag-over');
    });
    ws.addEventListener('dragleave', (e) => {
      const col = e.target.closest('.kanban-column');
      if (col) col.classList.remove('drag-over');
    });
    ws.addEventListener('drop', (e) => {
      const col = e.target.closest('.kanban-column');
      if (!col || !draggedId) return;
      e.preventDefault();
      col.classList.remove('drag-over');
      const targetEstado = col.getAttribute('data-kanban-col');
      const rec = state.reclamos.find((r) => r.id === draggedId);
      if (rec && rec.estado !== targetEstado) {
        handleStatusChange(draggedId, targetEstado);
      }
      draggedId = null;
    });

    // Modal Reclamo
    document.getElementById('reclamo-form').addEventListener('submit', handleReclamoFormSubmit);
    document.getElementById('btn-modal-close').addEventListener('click', UI.closeReclamoModal);
    document.getElementById('btn-modal-cancel').addEventListener('click', UI.closeReclamoModal);
    document.getElementById('btn-modal-delete').addEventListener('click', () => {
      const id = document.getElementById('f-id').value;
      if (id) openConfirmDelete(id);
    });
    document.getElementById('btn-modal-print').addEventListener('click', () => {
      const id = document.getElementById('f-id').value;
      const rec = state.reclamos.find((r) => r.id === id);
      if (rec) {
        Export.printFichaReclamo(
          rec,
          state.responsable,
          getLogoUrl(),
          Compliance.getDocControl(state.config, 'ficha_reclamo')
        );
      }
    });
    const reopenBtn = document.getElementById('btn-rec-reopen');
    if (reopenBtn) {
      reopenBtn.addEventListener('click', () => {
        const id = document.getElementById('f-id').value;
        const rec = state.reclamos.find((r) => r.id === id);
        if (!rec || !Compliance.canApproveOrReopen()) return;
        openReasonConfirm({
          title: 'Reabrir Reclamo Cerrado (ALCOA+)',
          text: `Indica la justificación para reabrir el caso ${rec.id_caso} y pasarlo a "En Revisión".`,
          confirmLabel: 'Sí, reabrir caso',
          confirmColorClass: 'bg-amber-600 hover:bg-amber-700',
          onConfirm: async (motivo) => {
            await Store.updateReclamo(rec.id, { estado: 'En Revisión' });
            await Compliance.recordAudit({
              modulo: 'reclamos',
              registroId: rec.id,
              codigoRegistro: rec.id_caso,
              accion: 'REAPERTURA',
              motivo,
              anterior: { estado: rec.estado },
              nuevo: { estado: 'En Revisión' }
            });
            state.reclamos = await Store.fetchReclamos();
            renderWorkspace();
            const updated = state.reclamos.find((r) => r.id === rec.id);
            if (updated) openReclamoDetail(updated);
            UI.showToast(`Reclamo ${rec.id_caso} reabierto.`, 'info');
          }
        });
      });
    }
    document.getElementById('btn-modal-copy').addEventListener('click', async () => {
      const id = document.getElementById('f-id').value;
      const rec = state.reclamos.find((r) => r.id === id);
      if (rec) {
        const ok = await Export.copyResumenTexto(rec);
        UI.showToast(
          ok ? 'Resumen copiado al portapapeles.' : 'No se pudo copiar.',
          ok ? 'success' : 'error'
        );
      }
    });

    // Confirmación con motivo obligatorio (ALCOA+)
    document.getElementById('btn-confirm-cancel').addEventListener('click', closeConfirmDelete);
    document.getElementById('btn-confirm-yes').addEventListener('click', async () => {
      const reason = (document.getElementById('confirm-reason-input').value || '').trim();
      if (!reason) {
        UI.showToast('Debes escribir el motivo / justificación obligatoria.', 'error');
        return;
      }
      try {
        if (typeof state.pendingConfirmHandler === 'function') {
          await state.pendingConfirmHandler(reason);
          closeConfirmDelete();
          return;
        }
        if (Modules && Modules.hasPendingDelete()) {
          await Modules.confirmPendingDelete(reason);
          closeConfirmDelete();
          return;
        }
      } catch (err) {
        UI.showToast(err.message || 'No se pudo completar la acción.', 'error');
      }
    });

    // Pestañas y contenido de Modal Configuración
    function switchConfigTab(tabKey) {
      document.querySelectorAll('[data-cfg-tab]').forEach((b) => {
        const active = b.getAttribute('data-cfg-tab') === tabKey;
        b.className = `px-3 py-1.5 rounded-lg text-xs font-semibold ${
          active ? 'bg-[#5B2C91] text-white' : 'text-[#5F5B71] hover:bg-white'
        }`;
      });
      ['listas', 'documental', 'roles'].forEach((k) => {
        const p = document.getElementById(`cfg-panel-${k}`);
        if (p) p.classList.toggle('hidden', k !== tabKey);
      });
    }

    function renderDocControlConfig() {
      const box = document.getElementById('config-doc-control-container');
      if (!box) return;
      const dc = {
        ...D.CONTROL_DOCUMENTAL_DEFAULT,
        ...((state.draftConfig && state.draftConfig.control_documental) || {})
      };
      box.innerHTML = Object.keys(D.CONTROL_DOCUMENTAL_DEFAULT)
        .map((key) => {
          const item = { ...D.CONTROL_DOCUMENTAL_DEFAULT[key], ...(dc[key] || {}) };
          return `
            <div class="border border-[#E2DCEB] rounded-xl p-3 bg-[#FBF9FE] grid grid-cols-1 sm:grid-cols-4 gap-2 items-center">
              <div class="text-xs font-bold text-[#5B2C91]">${D.escapeHtml(item.titulo)}</div>
              <input type="text" data-dc-key="${key}" data-dc-field="codigo" value="${D.escapeHtml(item.codigo)}" placeholder="Código" class="px-2.5 py-1.5 text-xs bg-white border border-[#E2DCEB] rounded-lg font-mono" />
              <input type="text" data-dc-key="${key}" data-dc-field="revision" value="${D.escapeHtml(item.revision)}" placeholder="Revisión" class="px-2.5 py-1.5 text-xs bg-white border border-[#E2DCEB] rounded-lg" />
              <input type="text" data-dc-key="${key}" data-dc-field="vigencia" value="${D.escapeHtml(item.vigencia)}" placeholder="Vigencia (ej. 2026-01)" class="px-2.5 py-1.5 text-xs bg-white border border-[#E2DCEB] rounded-lg" />
            </div>`;
        })
        .join('');
    }

    async function renderRolesConfig() {
      const box = document.getElementById('config-roles-container');
      if (!box) return;
      try {
        const profiles = await Store.fetchAllProfiles();
        box.innerHTML = profiles
          .map((p) => {
            const opts = Object.keys(D.ROLES_DEFINICION)
              .map(
                (rk) =>
                  `<option value="${rk}" ${p.rol === rk ? 'selected' : ''}>${D.escapeHtml(D.ROLES_DEFINICION[rk].label)}</option>`
              )
              .join('');
            return `
              <div class="border border-[#E2DCEB] rounded-xl p-3 bg-[#FBF9FE] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div class="text-xs font-bold text-[#1E1B2E]">${D.escapeHtml(p.nombre_completo)}</div>
                  <div class="text-[11px] text-[#5F5B71]">${D.escapeHtml(p.email)}</div>
                </div>
                <select data-role-user-id="${D.escapeHtml(p.id)}" class="px-2.5 py-1.5 text-xs bg-white border border-[#E2DCEB] rounded-lg font-semibold">
                  ${opts}
                </select>
              </div>`;
          })
          .join('');

        box.querySelectorAll('[data-role-user-id]').forEach((sel) => {
          sel.addEventListener('change', async (e) => {
            const uid = sel.getAttribute('data-role-user-id');
            const newRol = e.target.value;
            try {
              await Store.updateProfileRole(uid, newRol);
              if (uid === state.profile.id) {
                state.profile.rol = newRol;
                renderRoleBadgeAndPermissions();
              }
              await Compliance.recordAudit({
                modulo: 'configuracion',
                registroId: uid,
                codigoRegistro: uid,
                accion: 'CONFIGURACION',
                motivo: `Cambio de rol BPM a ${newRol}`
              });
              UI.showToast('Rol actualizado correctamente.', 'success');
            } catch (err) {
              UI.showToast(err.message || 'No se pudo cambiar el rol.', 'error');
            }
          });
        });
      } catch (err) {
        box.innerHTML = `<div class="text-xs text-red-600">Error cargando perfiles: ${D.escapeHtml(err.message)}</div>`;
      }
    }

    document.querySelectorAll('[data-cfg-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchConfigTab(btn.getAttribute('data-cfg-tab'));
      });
    });

    // Modal Configuración
    document.getElementById('btn-open-config').addEventListener('click', () => {
      if (!Compliance.canManageConfig()) {
        UI.showToast('Solo Calidad / Admin puede modificar la configuración.', 'error');
        return;
      }
      state.draftConfig = JSON.parse(JSON.stringify(state.config));
      switchConfigTab('listas');
      UI.openConfigModal(state.draftConfig, Store.isDemoMode());
      renderDocControlConfig();
      renderRolesConfig();
    });
    document.getElementById('btn-config-close').addEventListener('click', UI.closeConfigModal);
    document.getElementById('btn-config-cancel').addEventListener('click', UI.closeConfigModal);

    const cfgContainer = document.getElementById('config-lists-container');
    cfgContainer.addEventListener('click', (e) => {
      const remBtn = e.target.closest('[data-cfg-remove]');
      if (remBtn) {
        const key = remBtn.getAttribute('data-cfg-remove');
        const idx = Number(remBtn.getAttribute('data-cfg-idx'));
        state.draftConfig[key].splice(idx, 1);
        UI.openConfigModal(state.draftConfig, Store.isDemoMode());
        return;
      }
      const addBtn = e.target.closest('[data-cfg-add]');
      if (addBtn) {
        const key = addBtn.getAttribute('data-cfg-add');
        const input = cfgContainer.querySelector(`[data-cfg-input="${key}"]`);
        const val = input ? input.value.trim() : '';
        if (!val) return;
        if (!state.draftConfig[key].includes(val)) {
          state.draftConfig[key].push(val);
        }
        UI.openConfigModal(state.draftConfig, Store.isDemoMode());
      }
    });

    document.getElementById('btn-config-save').addEventListener('click', async () => {
      const logoVal = document.getElementById('cfg-logo-url').value.trim();
      const companyVal = (document.getElementById('cfg-company-name') && document.getElementById('cfg-company-name').value.trim()) || '';
      state.draftConfig.branding = { logoUrl: logoVal, companyName: companyVal };

      const dcCopy = JSON.parse(
        JSON.stringify(state.draftConfig.control_documental || D.CONTROL_DOCUMENTAL_DEFAULT)
      );
      document.querySelectorAll('[data-dc-key]').forEach((inp) => {
        const k = inp.getAttribute('data-dc-key');
        const f = inp.getAttribute('data-dc-field');
        if (!dcCopy[k]) dcCopy[k] = { ...D.CONTROL_DOCUMENTAL_DEFAULT[k] };
        dcCopy[k][f] = inp.value.trim();
      });
      state.draftConfig.control_documental = dcCopy;

      try {
        state.config = await Store.saveConfig(state.draftConfig);
        await Compliance.recordAudit({
          modulo: 'configuracion',
          registroId: 'config',
          codigoRegistro: 'LISTAS / DOC-CONTROL',
          accion: 'CONFIGURACION',
          motivo: 'Actualización de listas, marca o control documental'
        });
        UI.closeConfigModal();
        renderAllLogos();
        syncFilterDropdowns();
        if (Compliance) {
          Compliance.setContext({
            profile: state.profile,
            logoUrl: getLogoUrl(),
            config: state.config
          });
        }
        if (Modules) {
          Modules.setContext({
            responsable: state.responsable,
            profile: state.profile,
            logoUrl: getLogoUrl(),
            config: state.config
          });
        }
        UI.showToast('Configuración guardada correctamente.', 'success');
      } catch (err) {
        UI.showToast(err.message || 'Error al guardar configuración.', 'error');
      }
    });

    document.getElementById('btn-reset-demo').addEventListener('click', async () => {
      await Store.resetDemoData();
      UI.closeConfigModal();
      await loadAppData();
      UI.showToast('Datos de ejemplo restaurados.', 'info');
    });

    // Cerrar modales con Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        UI.closeReclamoModal();
        UI.closeConfigModal();
        closeConfirmDelete();
        if (Modules) Modules.closeAllModals();
      }
    });

    if (Modules) Modules.bindEvents();
  }

  async function bootstrap() {
    bindEvents();
    try {
      const session = await Store.getSession();
      if (session) {
        await showAppView(session);
      } else {
        showLoginView();
      }
    } catch (err) {
      showLoginView();
      UI.showToast(err.message || 'Error al verificar sesión.', 'error');
    }
  }

  document.addEventListener('DOMContentLoaded', bootstrap);
})();
