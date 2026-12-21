/**
 * Módulos nuevos de DB Gestión:
 * 1. Plan de Calificación y Validación 2027 (+ Comité de Gobernanza + Condiciones Materias Primas)
 * 2. Calibración de Equipos (Metrología)
 * 3. Rondas de Verificación de Registros (BPM/BPD)
 */
window.GENIACARE_MODULES = (function () {
  const Store = window.GENIACARE_STORE;
  const UI = window.GENIACARE_UI;
  const D = window.GENIACARE_DEFAULTS;
  const Export = window.GENIACARE_EXPORT;
  const Compliance = window.GENIACARE_COMPLIANCE;

  const modState = {
    responsable: 'Damalys Briceño',
    profile: { nombre_completo: 'Damalys Briceño', rol: 'admin_calidad' },
    logoUrl: '',
    config: null,
    comiteChecklist: JSON.parse(JSON.stringify(D.COMITE_GOBERNANZA_DEFAULT)),
    calSubTab: 'cronograma', // 'cronograma' | 'materias_primas'
    planCalificacion: [],
    materiasPrimas: [],
    calibracion: [],
    rondas: [],
    filters: {
      calSearch: '',
      calCat: '',
      calEstado: '',
      calShowAnulados: false,
      mpSearch: '',
      eqSearch: '',
      eqEstado: '',
      eqArea: '',
      eqShowAnulados: false,
      ronSearch: '',
      ronArea: '',
      ronResultado: '',
      ronEstado: '',
      ronShowAnulados: false
    },
    modalEvidencias: {
      cal: [],
      eq: [],
      ron: []
    },
    pendingDelete: null // { table, id, modulo, codigo, oldItem }
  };

  function setContext({ responsable, profile, logoUrl, config }) {
    modState.responsable = responsable || 'Damalys Briceño';
    if (profile) modState.profile = profile;
    modState.logoUrl = logoUrl || '';
    modState.config = config || null;
    if (config && Array.isArray(config.comite_gobernanza)) {
      modState.comiteChecklist = JSON.parse(JSON.stringify(config.comite_gobernanza));
    }
    applyModulePermissions();
  }

  function applyModulePermissions() {
    const canC = Compliance.canCreate();
    ['btn-cal-new', 'btn-mp-new', 'btn-eq-new', 'btn-ron-new', 'btn-gob-add'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) b.classList.toggle('hidden', !canC);
    });
  }

  async function loadAll() {
    const [plan, mps, equipos, rondas] = await Promise.all([
      Store.fetchTable('plan_calificacion', 'mes_programado', true),
      Store.fetchTable('materias_primas_condiciones', 'material', true),
      Store.fetchTable('calibracion_equipos', 'codigo_interno', true),
      Store.fetchTable('rondas_verificacion', 'fecha', false)
    ]);
    modState.planCalificacion = plan;
    modState.materiasPrimas = mps;
    modState.calibracion = equipos;
    modState.rondas = rondas;
    renderAll();
  }

  function renderAll() {
    renderPlanCalificacion();
    renderCalibracion();
    renderRondas();
    UI.refreshIcons();
  }

  // ==========================================================================
  // MÓDULO 1: PLAN DE CALIFICACIÓN Y VALIDACIÓN 2027
  // ==========================================================================
  function renderComiteChecklist() {
    const container = document.getElementById('comite-checklist-list');
    if (!container) return;

    const doneCount = modState.comiteChecklist.filter((i) => i.completado).length;
    const total = modState.comiteChecklist.length;
    const counter = document.getElementById('comite-progress');
    if (counter) counter.textContent = `${doneCount}/${total} completadas`;

    container.innerHTML = modState.comiteChecklist
      .map(
        (item, idx) => `
      <div class="flex items-center justify-between gap-2 bg-[#FBF9FE] border border-[#E2DCEB] rounded-lg px-3 py-2">
        <label class="flex items-center gap-2.5 text-xs sm:text-sm cursor-pointer flex-1">
          <input type="checkbox" data-gob-toggle="${idx}" ${item.completado ? 'checked' : ''}
            class="w-4 h-4 accent-[#5B2C91] rounded cursor-pointer" />
          <span class="${item.completado ? 'line-through text-[#5F5B71]' : 'text-[#1E1B2E] font-medium'}">
            ${D.escapeHtml(item.texto)}
          </span>
        </label>
        <div class="flex items-center gap-1 shrink-0">
          <button type="button" data-gob-edit="${idx}" title="Editar tarea"
            class="p-1 rounded text-[#5F5B71] hover:text-[#5B2C91] hover:bg-[#F4F0FA]">
            <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
          </button>
          <button type="button" data-gob-del="${idx}" title="Eliminar tarea"
            class="p-1 rounded text-[#5F5B71] hover:text-red-600 hover:bg-red-50">
            <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
          </button>
        </div>
      </div>`
      )
      .join('');
  }

  function getFilteredPlan() {
    const q = modState.filters.calSearch.trim().toLowerCase();
    return modState.planCalificacion.filter((item) => {
      if (!modState.filters.calShowAnulados && item.anulado) return false;
      if (q) {
        const hay = [item.codigo, item.elemento, item.responsables, item.mes_programado]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (modState.filters.calCat && item.categoria !== modState.filters.calCat) return false;
      if (modState.filters.calEstado && item.estado !== modState.filters.calEstado) return false;
      return true;
    });
  }

  function getFilteredMP() {
    const q = modState.filters.mpSearch.trim().toLowerCase();
    if (!q) return modState.materiasPrimas;
    return modState.materiasPrimas.filter((m) =>
      [m.material, m.temperatura, m.humedad, m.condiciones_especiales, m.observaciones]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }

  function renderPlanCalificacion() {
    renderComiteChecklist();

    const btnCrono = document.getElementById('btn-cal-sub-crono');
    const btnMp = document.getElementById('btn-cal-sub-mp');
    const secCrono = document.getElementById('cal-subtab-cronograma');
    const secMp = document.getElementById('cal-subtab-mp');
    if (!secCrono || !secMp) return;

    const isCrono = modState.calSubTab === 'cronograma';
    secCrono.classList.toggle('hidden', !isCrono);
    secMp.classList.toggle('hidden', isCrono);

    if (btnCrono && btnMp) {
      const act = 'bg-[#5B2C91] text-white shadow-xs';
      const idle = 'text-[#5F5B71] hover:text-[#1E1B2E] hover:bg-white';
      btnCrono.className = `px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${isCrono ? act : idle}`;
      btnMp.className = `px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${!isCrono ? act : idle}`;
    }

    // Tabla Cronograma 2027
    const tbody = document.getElementById('cal-cronograma-tbody');
    if (tbody) {
      const rows = getFilteredPlan();
      tbody.innerHTML = rows.length
        ? rows
            .map((item) => {
              const estCls =
                item.estado === 'Completado'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : item.estado === 'En Progreso'
                  ? 'bg-[#F4F0FA] text-[#5B2C91] border-[#E2DCEB]'
                  : item.estado === 'Reprogramado'
                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                  : 'bg-slate-100 text-slate-700 border-slate-200';
              const evCount = Array.isArray(item.evidencias) ? item.evidencias.length : 0;
              const isVoid = Boolean(item.anulado);
              return `
              <tr class="border-b border-[#E2DCEB] ${isVoid ? 'bg-slate-100/80 opacity-75' : 'hover:bg-[#F4F0FA]/40'} transition-colors">
                <td class="px-3 py-3 font-bold text-[#5B2C91] tabular-nums whitespace-nowrap">
                  <span class="${isVoid ? 'line-through' : ''}">${D.escapeHtml(item.codigo)}</span>
                  ${isVoid ? '<span class="ml-1 text-[10px] font-bold px-1 py-0.5 rounded bg-red-100 text-red-700">ANULADO</span>' : ''}
                  ${evCount ? `<span class="ml-1 text-[10px] font-semibold px-1 py-0.5 rounded bg-[#F4F0FA] text-[#5B2C91]">📎 ${evCount}</span>` : ''}
                </td>
                <td class="px-3 py-3 font-medium text-[#1E1B2E] max-w-[260px]">
                  <div>${D.escapeHtml(item.elemento)}</div>
                  ${item.observaciones ? `<div class="text-[11px] text-[#5F5B71] truncate" title="${D.escapeHtml(item.observaciones)}">${D.escapeHtml(item.observaciones)}</div>` : ''}
                </td>
                <td class="px-3 py-3 whitespace-nowrap text-xs font-semibold text-[#5F5B71]">${D.escapeHtml(item.categoria)}</td>
                <td class="px-3 py-3 whitespace-nowrap text-xs font-semibold text-[#1E1B2E]">${D.escapeHtml(item.mes_programado)} 2027</td>
                <td class="px-3 py-3 whitespace-nowrap">
                  <span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-[#F4F0FA] text-[#5B2C91] border border-[#E2DCEB]">
                    ${D.escapeHtml(item.etapa_actual)}
                  </span>
                </td>
                <td class="px-3 py-3 text-xs text-[#5F5B71] max-w-[200px]">${D.escapeHtml(item.responsables || '—')}</td>
                <td class="px-3 py-3 whitespace-nowrap text-xs tabular-nums">${D.escapeHtml(D.formatDate(item.fecha_recalificacion))}</td>
                <td class="px-3 py-3 whitespace-nowrap">
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${estCls}">
                    ${D.escapeHtml(item.estado)}
                  </span>
                </td>
                <td class="px-3 py-3 whitespace-nowrap text-right">
                  <button type="button" data-cal-edit="${D.escapeHtml(item.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-[#5B2C91] hover:bg-[#F4F0FA]" title="Ver / Editar">
                    <i data-lucide="pencil" class="w-4 h-4"></i>
                  </button>
                  ${
                    !isVoid && Compliance.canVoid()
                      ? `<button type="button" data-cal-del="${D.escapeHtml(item.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-red-600 hover:bg-red-50" title="Anular (ALCOA+)">
                          <i data-lucide="ban" class="w-4 h-4"></i>
                        </button>`
                      : ''
                  }
                </td>
              </tr>`;
            })
            .join('')
        : '<tr><td colspan="9" class="text-center py-8 text-xs text-[#5F5B71]">No hay elementos en el Plan 2027 con los filtros actuales.</td></tr>';
    }

    // Tabla Materias Primas
    const mpTbody = document.getElementById('mp-condiciones-tbody');
    if (mpTbody) {
      const mps = getFilteredMP();
      mpTbody.innerHTML = mps.length
        ? mps
            .map(
              (m) => `
            <tr class="border-b border-[#E2DCEB] hover:bg-[#F4F0FA]/40 transition-colors">
              <td class="px-3.5 py-2.5 font-semibold text-[#1E1B2E]">${D.escapeHtml(m.material)}</td>
              <td class="px-3.5 py-2.5 text-xs font-medium text-[#5B2C91] tabular-nums">${D.escapeHtml(m.temperatura || '—')}</td>
              <td class="px-3.5 py-2.5 text-xs text-[#1E1B2E] tabular-nums">${D.escapeHtml(m.humedad || '—')}</td>
              <td class="px-3.5 py-2.5 text-xs text-[#5F5B71]">${D.escapeHtml(m.condiciones_especiales || '—')}</td>
              <td class="px-3.5 py-2.5 text-xs text-[#5F5B71] max-w-[240px]">${D.escapeHtml(m.observaciones || '—')}</td>
              <td class="px-3.5 py-2.5 whitespace-nowrap text-right">
                <button type="button" data-mp-edit="${D.escapeHtml(m.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-[#5B2C91] hover:bg-[#F4F0FA]" title="Editar">
                  <i data-lucide="pencil" class="w-4 h-4"></i>
                </button>
                <button type="button" data-mp-del="${D.escapeHtml(m.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-red-600 hover:bg-red-50" title="Eliminar">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </td>
            </tr>`
            )
            .join('')
        : '<tr><td colspan="6" class="text-center py-8 text-xs text-[#5F5B71]">No se encontraron materias primas.</td></tr>';
    }
  }

  // ==========================================================================
  // MÓDULO 2: CALIBRACIÓN DE EQUIPOS (METROLOGÍA)
  // ==========================================================================
  function getFilteredCalibracion() {
    const q = modState.filters.eqSearch.trim().toLowerCase();
    return modState.calibracion.filter((eq) => {
      if (!modState.filters.eqShowAnulados && eq.anulado) return false;
      const st = D.getCalibracionStatus(eq.fecha_proximo_vencimiento);
      if (q) {
        const hay = [eq.codigo_interno, eq.nombre_equipo, eq.marca_modelo, eq.numero_serie, eq.area_ubicacion]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (modState.filters.eqEstado && st.code !== modState.filters.eqEstado) return false;
      if (modState.filters.eqArea && eq.area_ubicacion !== modState.filters.eqArea) return false;
      return true;
    });
  }

  function renderCalibracion() {
    const total = modState.calibracion.length;
    let vigentes = 0;
    let porVencer = 0;
    let vencidos = 0;
    const areas = new Set();

    modState.calibracion.forEach((eq) => {
      if (eq.anulado) return;
      if (eq.area_ubicacion) areas.add(eq.area_ubicacion);
      const st = D.getCalibracionStatus(eq.fecha_proximo_vencimiento);
      if (st.code === 'vigente') vigentes += 1;
      else if (st.code === 'por_vencer') porVencer += 1;
      else if (st.code === 'vencido') vencidos += 1;
    });

    const elT = document.getElementById('eq-kpi-total');
    const elV = document.getElementById('eq-kpi-vigentes');
    const elP = document.getElementById('eq-kpi-porvencer');
    const elVe = document.getElementById('eq-kpi-vencidos');
    if (elT) elT.textContent = total;
    if (elV) elV.textContent = vigentes;
    if (elP) elP.textContent = porVencer;
    if (elVe) elVe.textContent = vencidos;

    UI.populateSelectOptions(
      document.getElementById('eq-filter-area'),
      Array.from(areas).sort(),
      modState.filters.eqArea,
      'Todas las áreas'
    );

    const tbody = document.getElementById('calibracion-tbody');
    if (!tbody) return;
    const rows = getFilteredCalibracion();

    tbody.innerHTML = rows.length
      ? rows
          .map((eq) => {
            const st = D.getCalibracionStatus(eq.fecha_proximo_vencimiento);
            const evCount = Array.isArray(eq.evidencias) ? eq.evidencias.length : 0;
            const isVoid = Boolean(eq.anulado);
            return `
          <tr class="border-b border-[#E2DCEB] ${isVoid ? 'bg-slate-100/80 opacity-75' : 'hover:bg-[#F4F0FA]/40'} transition-colors">
            <td class="px-3.5 py-3 font-bold text-[#5B2C91] tabular-nums whitespace-nowrap">
              <span class="${isVoid ? 'line-through' : ''}">${D.escapeHtml(eq.codigo_interno)}</span>
              ${isVoid ? '<span class="ml-1 text-[10px] font-bold px-1 py-0.5 rounded bg-red-100 text-red-700">ANULADO</span>' : ''}
              ${evCount ? `<span class="ml-1 text-[10px] font-semibold px-1 py-0.5 rounded bg-[#F4F0FA] text-[#5B2C91]">📎 ${evCount}</span>` : ''}
            </td>
            <td class="px-3.5 py-3">
              <div class="font-semibold text-[#1E1B2E]">${D.escapeHtml(eq.nombre_equipo)}</div>
              <div class="text-xs text-[#5F5B71]">${D.escapeHtml(eq.marca_modelo || '—')} &bull; S/N: <span class="tabular-nums">${D.escapeHtml(eq.numero_serie || '—')}</span></div>
            </td>
            <td class="px-3.5 py-3 text-xs text-[#1E1B2E]">${D.escapeHtml(eq.area_ubicacion || '—')}</td>
            <td class="px-3.5 py-3 text-xs text-[#5F5B71] tabular-nums">${D.escapeHtml(eq.rango_medicion || '—')}</td>
            <td class="px-3.5 py-3 text-xs text-[#5F5B71]">
              <div>${D.escapeHtml(eq.laboratorio || '—')}</div>
              <div class="text-[11px] tabular-nums">Cert: ${D.escapeHtml(eq.numero_certificado || '—')}</div>
            </td>
            <td class="px-3.5 py-3 text-xs tabular-nums whitespace-nowrap">
              <div>Últ: ${D.escapeHtml(D.formatDate(eq.fecha_ultima_calibracion))}</div>
              <div class="font-semibold text-[#1E1B2E]">Próx: ${D.escapeHtml(D.formatDate(eq.fecha_proximo_vencimiento))} (${eq.frecuencia_meses || 12}m)</div>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${st.badgeClass}">
                ${D.escapeHtml(st.label)}
              </span>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap text-right">
              <button type="button" data-eq-edit="${D.escapeHtml(eq.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-[#5B2C91] hover:bg-[#F4F0FA]" title="Ver / Editar">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              ${
                !isVoid && Compliance.canVoid()
                  ? `<button type="button" data-eq-del="${D.escapeHtml(eq.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-red-600 hover:bg-red-50" title="Anular (ALCOA+)">
                      <i data-lucide="ban" class="w-4 h-4"></i>
                    </button>`
                  : ''
              }
            </td>
          </tr>`;
          })
          .join('')
      : '<tr><td colspan="8" class="text-center py-8 text-xs text-[#5F5B71]">No hay equipos registrados con los filtros actuales.</td></tr>';
  }

  // ==========================================================================
  // MÓDULO 3: RONDAS DE VERIFICACIÓN DE REGISTROS (BPM/BPD)
  // ==========================================================================
  function getFilteredRondas() {
    const q = modState.filters.ronSearch.trim().toLowerCase();
    return modState.rondas.filter((r) => {
      if (!modState.filters.ronShowAnulados && r.anulado) return false;
      if (q) {
        const hay = [r.codigo, r.area_verificada, r.formato_revisado, r.responsable, r.descripcion_hallazgo]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (modState.filters.ronArea && r.area_verificada !== modState.filters.ronArea) return false;
      if (modState.filters.ronResultado && r.resultado !== modState.filters.ronResultado) return false;
      if (modState.filters.ronEstado && r.estado !== modState.filters.ronEstado) return false;
      return true;
    });
  }

  function renderRondas() {
    const activeRondas = modState.rondas.filter((r) => !r.anulado);
    const total = activeRondas.length;
    let scoreSum = 0;
    let abiertos = 0;
    const areas = new Set(D.AREAS_RONDAS);

    activeRondas.forEach((r) => {
      if (r.area_verificada) areas.add(r.area_verificada);
      if (r.resultado === 'Cumple') scoreSum += 100;
      else if (r.resultado === 'Cumple con observaciones') scoreSum += 70;
      if (r.estado !== 'Cerrado') abiertos += 1;
    });

    const pct = total ? Math.round(scoreSum / total) : 0;
    const elT = document.getElementById('ron-kpi-total');
    const elP = document.getElementById('ron-kpi-pct');
    const elA = document.getElementById('ron-kpi-abiertos');
    if (elT) elT.textContent = total;
    if (elP) elP.textContent = `${pct}%`;
    if (elA) elA.textContent = abiertos;

    UI.populateSelectOptions(
      document.getElementById('ron-filter-area'),
      Array.from(areas),
      modState.filters.ronArea,
      'Todas las áreas'
    );

    const tbody = document.getElementById('rondas-tbody');
    if (!tbody) return;
    const rows = getFilteredRondas();

    tbody.innerHTML = rows.length
      ? rows
          .map((r) => {
            const resCls =
              r.resultado === 'Cumple'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : r.resultado === 'Cumple con observaciones'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-red-50 text-red-700 border-red-200';
            const estCls =
              r.estado === 'Cerrado'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : r.estado === 'En seguimiento'
                ? 'bg-amber-50 text-amber-800 border-amber-200'
                : 'bg-[#F4F0FA] text-[#5B2C91] border-[#E2DCEB]';
            const evCount = Array.isArray(r.evidencias) ? r.evidencias.length : 0;
            const isVoid = Boolean(r.anulado);
            return `
          <tr class="border-b border-[#E2DCEB] ${isVoid ? 'bg-slate-100/80 opacity-75' : 'hover:bg-[#F4F0FA]/40'} transition-colors">
            <td class="px-3.5 py-3 font-bold text-[#5B2C91] tabular-nums whitespace-nowrap">
              <span class="${isVoid ? 'line-through' : ''}">${D.escapeHtml(r.codigo)}</span>
              ${isVoid ? '<span class="ml-1 text-[10px] font-bold px-1 py-0.5 rounded bg-red-100 text-red-700">ANULADO</span>' : ''}
              ${evCount ? `<span class="ml-1 text-[10px] font-semibold px-1 py-0.5 rounded bg-[#F4F0FA] text-[#5B2C91]">📎 ${evCount}</span>` : ''}
            </td>
            <td class="px-3.5 py-3 text-xs tabular-nums whitespace-nowrap">${D.escapeHtml(D.formatDate(r.fecha))}</td>
            <td class="px-3.5 py-3 text-xs font-semibold text-[#1E1B2E]">${D.escapeHtml(r.area_verificada)}</td>
            <td class="px-3.5 py-3 text-xs text-[#1E1B2E] max-w-[200px]">${D.escapeHtml(r.formato_revisado)}</td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${resCls}">${D.escapeHtml(r.resultado)}</span>
            </td>
            <td class="px-3.5 py-3 text-xs text-[#5F5B71] max-w-[240px]">
              <div class="truncate" title="${D.escapeHtml(r.descripcion_hallazgo)}">${D.escapeHtml(r.descripcion_hallazgo || '—')}</div>
              ${r.accion_correctiva && r.accion_correctiva !== 'N/A' ? `<div class="text-[11px] text-[#5B2C91] truncate" title="${D.escapeHtml(r.accion_correctiva)}">Acción: ${D.escapeHtml(r.accion_correctiva)}</div>` : ''}
            </td>
            <td class="px-3.5 py-3 text-xs text-[#1E1B2E] whitespace-nowrap">${D.escapeHtml(r.responsable || '—')}</td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${estCls}">${D.escapeHtml(r.estado)}</span>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap text-right">
              <button type="button" data-ron-edit="${D.escapeHtml(r.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-[#5B2C91] hover:bg-[#F4F0FA]" title="Ver / Editar">
                <i data-lucide="pencil" class="w-4 h-4"></i>
              </button>
              ${
                !isVoid && Compliance.canVoid()
                  ? `<button type="button" data-ron-del="${D.escapeHtml(r.id)}" class="p-1.5 rounded-lg text-[#5F5B71] hover:text-red-600 hover:bg-red-50" title="Anular (ALCOA+)">
                      <i data-lucide="ban" class="w-4 h-4"></i>
                    </button>`
                  : ''
              }
            </td>
          </tr>`;
          })
          .join('')
      : '<tr><td colspan="9" class="text-center py-8 text-xs text-[#5F5B71]">No hay rondas registradas con los filtros actuales.</td></tr>';
  }

  // ==========================================================================
  // MODALES CRUD Y EVENTOS
  // ==========================================================================
  function openCalModal(item) {
    const isEdit = Boolean(item);
    document.getElementById('cal-modal-title').textContent = isEdit
      ? `Editar Plan ${item.codigo}`
      : 'Nuevo Elemento — Plan de Calificación 2027';
    document.getElementById('cal-f-id').value = isEdit ? item.id : '';
    document.getElementById('cal-f-codigo').value = isEdit
      ? item.codigo
      : `CAL-2027-${String(modState.planCalificacion.length + 1).padStart(3, '0')}`;
    document.getElementById('cal-f-elemento').value = isEdit ? item.elemento || '' : '';
    UI.populateSelectOptions(
      document.getElementById('cal-f-categoria'),
      D.CATEGORIAS_CALIFICACION,
      isEdit ? item.categoria : 'Equipos'
    );
    UI.populateSelectOptions(
      document.getElementById('cal-f-mes'),
      D.MESES_2027,
      isEdit ? item.mes_programado : 'Enero'
    );
    UI.populateSelectOptions(
      document.getElementById('cal-f-etapa'),
      D.ETAPAS_CALIFICACION,
      isEdit ? item.etapa_actual : 'Revisión de Protocolo'
    );
    UI.populateSelectOptions(
      document.getElementById('cal-f-estado'),
      D.ESTADOS_CALIFICACION,
      isEdit ? item.estado : 'Programado'
    );
    document.getElementById('cal-f-responsables').value = isEdit
      ? item.responsables || ''
      : 'Dirección de Operaciones, Calidad';
    document.getElementById('cal-f-recalificacion').value = isEdit
      ? (item.fecha_recalificacion || '').slice(0, 10)
      : '2028-01-31';
    document.getElementById('cal-f-obs').value = isEdit ? item.observaciones || '' : '';
    document.getElementById('cal-f-motivo').value = '';
    modState.modalEvidencias.cal = isEdit && Array.isArray(item.evidencias) ? [...item.evidencias] : [];
    const locked = isEdit && Compliance.isRecordLocked('calificacion', item);
    const readOnly = locked || !Compliance.canEditOpen();
    const banner = document.getElementById('cal-locked-banner');
    const reopenBtn = document.getElementById('btn-cal-reopen');
    if (banner) banner.classList.toggle('hidden', !locked);
    if (reopenBtn) reopenBtn.classList.toggle('hidden', !(locked && !item.anulado && Compliance.canApproveOrReopen()));
    Compliance.setFormReadOnly(document.getElementById('calificacion-form'), readOnly);
    Compliance.renderEvidenciasWidget(document.getElementById('cal-evidencias-box'), modState.modalEvidencias.cal, {
      locked,
      readOnly: !Compliance.canEditOpen(),
      modulo: 'calificacion',
      recordId: isEdit ? item.id : 'nuevo',
      onChange: (list) => { modState.modalEvidencias.cal = list; }
    });
    document.getElementById('calificacion-modal').classList.remove('hidden');
  }

  function openMpModal(item) {
    const isEdit = Boolean(item);
    document.getElementById('mp-modal-title').textContent = isEdit
      ? `Editar Condiciones: ${item.material}`
      : 'Nueva Materia Prima';
    document.getElementById('mp-f-id').value = isEdit ? item.id : '';
    document.getElementById('mp-f-material').value = isEdit ? item.material || '' : '';
    document.getElementById('mp-f-temp').value = isEdit ? item.temperatura || '' : '';
    document.getElementById('mp-f-humedad').value = isEdit ? item.humedad || '' : '';
    document.getElementById('mp-f-especiales').value = isEdit ? item.condiciones_especiales || '' : '';
    document.getElementById('mp-f-obs').value = isEdit ? item.observaciones || '' : '';
    document.getElementById('mp-modal').classList.remove('hidden');
  }

  function openEqModal(item) {
    const isEdit = Boolean(item);
    document.getElementById('eq-modal-title').textContent = isEdit
      ? `Editar Equipo ${item.codigo_interno}`
      : 'Registrar Equipo de Medición';
    document.getElementById('eq-f-id').value = isEdit ? item.id : '';
    document.getElementById('eq-f-codigo').value = isEdit
      ? item.codigo_interno
      : `MET-EQ-${String(modState.calibracion.length + 1).padStart(3, '0')}`;
    document.getElementById('eq-f-nombre').value = isEdit ? item.nombre_equipo || '' : '';
    document.getElementById('eq-f-marca').value = isEdit ? item.marca_modelo || '' : '';
    document.getElementById('eq-f-serie').value = isEdit ? item.numero_serie || '' : '';
    document.getElementById('eq-f-area').value = isEdit ? item.area_ubicacion || '' : '';
    document.getElementById('eq-f-rango').value = isEdit ? item.rango_medicion || '' : '';
    document.getElementById('eq-f-lab').value = isEdit ? item.laboratorio || '' : '';
    document.getElementById('eq-f-cert').value = isEdit ? item.numero_certificado || '' : '';
    document.getElementById('eq-f-ultima').value = isEdit
      ? (item.fecha_ultima_calibracion || '').slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    document.getElementById('eq-f-freq').value = isEdit ? item.frecuencia_meses || 12 : 12;
    document.getElementById('eq-f-prox').value = isEdit
      ? (item.fecha_proximo_vencimiento || '').slice(0, 10)
      : '';
    document.getElementById('eq-f-obs').value = isEdit ? item.observaciones || '' : '';
    document.getElementById('eq-f-motivo').value = '';
    if (!isEdit) recalcNextCalibrationDate();
    modState.modalEvidencias.eq = isEdit && Array.isArray(item.evidencias) ? [...item.evidencias] : [];
    const locked = isEdit && Boolean(item.anulado);
    const readOnly = locked || !Compliance.canEditOpen();
    const banner = document.getElementById('eq-locked-banner');
    if (banner) banner.classList.toggle('hidden', !locked);
    Compliance.setFormReadOnly(document.getElementById('calibracion-form'), readOnly);
    Compliance.renderEvidenciasWidget(document.getElementById('eq-evidencias-box'), modState.modalEvidencias.eq, {
      locked,
      readOnly: !Compliance.canEditOpen(),
      modulo: 'calibracion',
      recordId: isEdit ? item.id : 'nuevo',
      onChange: (list) => { modState.modalEvidencias.eq = list; }
    });
    document.getElementById('calibracion-modal').classList.remove('hidden');
  }

  function recalcNextCalibrationDate() {
    const lastStr = document.getElementById('eq-f-ultima').value;
    const months = parseInt(document.getElementById('eq-f-freq').value, 10) || 12;
    if (!lastStr) return;
    const d = new Date(lastStr + 'T00:00:00');
    if (Number.isNaN(d.getTime())) return;
    d.setMonth(d.getMonth() + months);
    document.getElementById('eq-f-prox').value = d.toISOString().slice(0, 10);
  }

  function openRondaModal(item) {
    const isEdit = Boolean(item);
    document.getElementById('ron-modal-title').textContent = isEdit
      ? `Editar Ronda ${item.codigo}`
      : 'Registrar Ronda de Verificación (BPM/BPD)';
    document.getElementById('ron-f-id').value = isEdit ? item.id : '';
    document.getElementById('ron-f-codigo').value = isEdit
      ? item.codigo
      : `RVR-2027-${String(modState.rondas.length + 1).padStart(3, '0')}`;
    document.getElementById('ron-f-fecha').value = isEdit
      ? (item.fecha || '').slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    UI.populateSelectOptions(
      document.getElementById('ron-f-area'),
      D.AREAS_RONDAS,
      isEdit ? item.area_verificada : D.AREAS_RONDAS[0]
    );
    document.getElementById('ron-f-formato').value = isEdit ? item.formato_revisado || '' : '';
    UI.populateSelectOptions(
      document.getElementById('ron-f-resultado'),
      D.RESULTADOS_RONDAS,
      isEdit ? item.resultado : 'Cumple'
    );
    document.getElementById('ron-f-hallazgo').value = isEdit ? item.descripcion_hallazgo || '' : '';
    document.getElementById('ron-f-accion').value = isEdit ? item.accion_correctiva || '' : '';
    document.getElementById('ron-f-resp').value = isEdit
      ? item.responsable || ''
      : modState.responsable;
    UI.populateSelectOptions(
      document.getElementById('ron-f-estado'),
      D.ESTADOS_RONDAS,
      isEdit ? item.estado : 'Abierto'
    );
    document.getElementById('ron-f-causa-raiz').value = isEdit ? item.causa_raiz || '' : '';
    document.getElementById('ron-f-capa-resp').value = isEdit ? item.capa_responsable || '' : '';
    document.getElementById('ron-f-capa-fecha').value = isEdit ? (item.capa_fecha_compromiso || '').slice(0, 10) : '';
    document.getElementById('ron-f-eficacia-ok').checked = Boolean(isEdit && item.eficacia_verificada);
    document.getElementById('ron-f-eficacia-notas').value = isEdit ? item.eficacia_notas || '' : '';
    document.getElementById('ron-f-motivo').value = '';
    modState.modalEvidencias.ron = isEdit && Array.isArray(item.evidencias) ? [...item.evidencias] : [];
    const locked = isEdit && Compliance.isRecordLocked('rondas', item);
    const readOnly = locked || !Compliance.canEditOpen();
    const banner = document.getElementById('ron-locked-banner');
    const reopenBtn = document.getElementById('btn-ron-reopen');
    if (banner) banner.classList.toggle('hidden', !locked);
    if (reopenBtn) reopenBtn.classList.toggle('hidden', !(locked && !item.anulado && Compliance.canApproveOrReopen()));
    Compliance.setFormReadOnly(document.getElementById('ronda-form'), readOnly);
    Compliance.renderEvidenciasWidget(document.getElementById('ron-evidencias-box'), modState.modalEvidencias.ron, {
      locked,
      readOnly: !Compliance.canEditOpen(),
      modulo: 'rondas',
      recordId: isEdit ? item.id : 'nuevo',
      onChange: (list) => { modState.modalEvidencias.ron = list; }
    });
    document.getElementById('ronda-modal').classList.remove('hidden');
  }

  function askDelete(table, id, label, modulo, codigo) {
    if (!Compliance.canVoid()) {
      UI.showToast('Solo Calidad / Admin puede anular o eliminar registros.', 'error');
      return;
    }
    modState.pendingDelete = { table, id, modulo: modulo || table, codigo: codigo || label };
    document.getElementById('confirm-modal-title').textContent = 'Anular Registro (ALCOA+)';
    document.getElementById('confirm-delete-text').textContent =
      `El registro "${label}" quedará marcado como ANULADO (sin borrado físico) y registrado en la pista de auditoría.`;
    const yesBtn = document.getElementById('btn-confirm-yes');
    yesBtn.textContent = 'Sí, anular';
    yesBtn.className = 'px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold';
    document.getElementById('confirm-reason-input').value = '';
    document.getElementById('confirm-modal').classList.remove('hidden');
  }

  function bindEvents() {
    // Sub-tabs Plan 2027
    document.getElementById('btn-cal-sub-crono').addEventListener('click', () => {
      modState.calSubTab = 'cronograma';
      renderPlanCalificacion();
      UI.refreshIcons();
    });
    document.getElementById('btn-cal-sub-mp').addEventListener('click', () => {
      modState.calSubTab = 'materias_primas';
      renderPlanCalificacion();
      UI.refreshIcons();
    });

    // Checklist Gobernanza
    document.getElementById('btn-gob-add').addEventListener('click', async () => {
      const input = document.getElementById('gob-new-input');
      const txt = input.value.trim();
      if (!txt) return;
      modState.comiteChecklist.push({ id: `gob-${Date.now()}`, texto: txt, completado: false });
      input.value = '';
      await Store.saveConfigKey('comite_gobernanza', modState.comiteChecklist);
      renderComiteChecklist();
      UI.refreshIcons();
      UI.showToast('Tarea agregada al Comité.', 'success');
    });

    document.getElementById('comite-checklist-list').addEventListener('click', async (e) => {
      const chk = e.target.closest('[data-gob-toggle]');
      if (chk) {
        const idx = Number(chk.getAttribute('data-gob-toggle'));
        modState.comiteChecklist[idx].completado = chk.checked;
        await Store.saveConfigKey('comite_gobernanza', modState.comiteChecklist);
        renderComiteChecklist();
        UI.refreshIcons();
        return;
      }
      const editBtn = e.target.closest('[data-gob-edit]');
      if (editBtn) {
        const idx = Number(editBtn.getAttribute('data-gob-edit'));
        const nuevo = window.prompt('Editar tarea del Comité:', modState.comiteChecklist[idx].texto);
        if (nuevo && nuevo.trim()) {
          modState.comiteChecklist[idx].texto = nuevo.trim();
          await Store.saveConfigKey('comite_gobernanza', modState.comiteChecklist);
          renderComiteChecklist();
          UI.refreshIcons();
        }
        return;
      }
      const delBtn = e.target.closest('[data-gob-del]');
      if (delBtn) {
        const idx = Number(delBtn.getAttribute('data-gob-del'));
        modState.comiteChecklist.splice(idx, 1);
        await Store.saveConfigKey('comite_gobernanza', modState.comiteChecklist);
        renderComiteChecklist();
        UI.refreshIcons();
      }
    });

    // Filtros Plan 2027
    document.getElementById('cal-filter-search').addEventListener('input', (e) => {
      modState.filters.calSearch = e.target.value;
      renderPlanCalificacion();
      UI.refreshIcons();
    });
    document.getElementById('cal-filter-cat').addEventListener('change', (e) => {
      modState.filters.calCat = e.target.value;
      renderPlanCalificacion();
      UI.refreshIcons();
    });
    document.getElementById('cal-filter-estado').addEventListener('change', (e) => {
      modState.filters.calEstado = e.target.value;
      renderPlanCalificacion();
      UI.refreshIcons();
    });
    const elCalAnul = document.getElementById('cal-show-anulados');
    if (elCalAnul) {
      elCalAnul.addEventListener('change', (e) => {
        modState.filters.calShowAnulados = e.target.checked;
        renderPlanCalificacion();
        UI.refreshIcons();
      });
    }
    document.getElementById('mp-filter-search').addEventListener('input', (e) => {
      modState.filters.mpSearch = e.target.value;
      renderPlanCalificacion();
      UI.refreshIcons();
    });

    // Botones Plan 2027
    document.getElementById('btn-cal-new').addEventListener('click', () => openCalModal(null));
    document.getElementById('btn-mp-new').addEventListener('click', () => openMpModal(null));
    document.getElementById('btn-cal-csv').addEventListener('click', () => {
      if (modState.calSubTab === 'cronograma') {
        const rows = getFilteredPlan().map((i) => [
          i.codigo, i.elemento, i.categoria, `${i.mes_programado} 2027`,
          i.etapa_actual, i.responsables || '', D.formatDate(i.fecha_recalificacion),
          i.estado, i.observaciones || ''
        ]);
        Export.exportGenericCSV({
          filenamePrefix: 'DB_Plan_Calificacion_2027',
          headers: ['Codigo', 'Elemento/Area', 'Categoria', 'Mes 2027', 'Etapa', 'Responsables', 'Recalificacion', 'Estado', 'Observaciones'],
          rows
        });
      } else {
        const rows = getFilteredMP().map((m) => [
          m.material, m.temperatura || '', m.humedad || '', m.condiciones_especiales || '', m.observaciones || ''
        ]);
        Export.exportGenericCSV({
          filenamePrefix: 'DB_Condiciones_Materias_Primas',
          headers: ['Material', 'Temperatura', 'Humedad', 'Condiciones Especiales', 'Observaciones'],
          rows
        });
      }
      UI.showToast('CSV exportado.', 'success');
    });

    document.getElementById('btn-cal-print').addEventListener('click', () => {
      if (modState.calSubTab === 'cronograma') {
        const rows = getFilteredPlan().map((i) => [
          i.codigo, i.elemento, i.categoria, `${i.mes_programado} 2027`,
          i.etapa_actual, i.responsables || '—', D.formatDate(i.fecha_recalificacion), i.estado
        ]);
        Export.printTableReport({
          moduleTitle: 'DB CALIDAD · PLAN MAESTRO DE CALIFICACIÓN Y VALIDACIÓN 2027',
          subtitle: `Total registros: ${rows.length}`,
          columns: ['Código', 'Elemento / Área', 'Categoría', 'Mes', 'Etapa', 'Responsables', 'Recalificación', 'Estado'],
          rows,
          responsable: modState.responsable,
          logoUrl: modState.logoUrl,
          docControl: Compliance.getDocControl(modState.config, 'plan_calificacion'),
          orientation: 'landscape'
        });
      } else {
        const rows = getFilteredMP().map((m) => [
          m.material, m.temperatura || '—', m.humedad || '—', m.condiciones_especiales || '—', m.observaciones || '—'
        ]);
        Export.printTableReport({
          moduleTitle: 'DB CALIDAD · CONDICIONES CRÍTICAS DE MATERIAS PRIMAS',
          subtitle: `Referencia para calificación de almacenes (${rows.length} materiales)`,
          columns: ['Material', 'Temperatura', 'Humedad', 'Condiciones Especiales', 'Observaciones'],
          rows,
          responsable: modState.responsable,
          logoUrl: modState.logoUrl,
          docControl: Compliance.getDocControl(modState.config, 'materias_primas'),
          orientation: 'landscape'
        });
      }
    });

    // Delegación tablas Plan 2027 y MP
    document.getElementById('cal-cronograma-tbody').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-cal-edit]');
      if (ed) {
        const item = modState.planCalificacion.find((x) => x.id === ed.getAttribute('data-cal-edit'));
        if (item) openCalModal(item);
        return;
      }
      const del = e.target.closest('[data-cal-del]');
      if (del) {
        const item = modState.planCalificacion.find((x) => x.id === del.getAttribute('data-cal-del'));
        if (item) askDelete('plan_calificacion', item.id, `${item.codigo} - ${item.elemento}`, 'calificacion', item.codigo);
      }
    });

    document.getElementById('mp-condiciones-tbody').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-mp-edit]');
      if (ed) {
        const item = modState.materiasPrimas.find((x) => x.id === ed.getAttribute('data-mp-edit'));
        if (item) openMpModal(item);
        return;
      }
      const del = e.target.closest('[data-mp-del]');
      if (del) {
        const item = modState.materiasPrimas.find((x) => x.id === del.getAttribute('data-mp-del'));
        if (item) askDelete('materias_primas_condiciones', item.id, item.material);
      }
    });

    // Submit Plan 2027
    document.getElementById('calificacion-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('cal-f-id').value;
      const payload = {
        codigo: document.getElementById('cal-f-codigo').value.trim(),
        elemento: document.getElementById('cal-f-elemento').value.trim(),
        categoria: document.getElementById('cal-f-categoria').value,
        mes_programado: document.getElementById('cal-f-mes').value,
        etapa_actual: document.getElementById('cal-f-etapa').value,
        responsables: document.getElementById('cal-f-responsables').value.trim(),
        fecha_recalificacion: document.getElementById('cal-f-recalificacion').value || null,
        estado: document.getElementById('cal-f-estado').value,
        observaciones: document.getElementById('cal-f-obs').value.trim(),
        evidencias: modState.modalEvidencias.cal
      };
      const motivo = (document.getElementById('cal-f-motivo').value || '').trim();
      try {
        if (id) {
          const oldItem = modState.planCalificacion.find((x) => x.id === id) || null;
          await Store.updateRow('plan_calificacion', id, payload);
          await Compliance.recordAudit({
            modulo: 'calificacion',
            registroId: id,
            codigoRegistro: payload.codigo,
            accion: 'EDICION',
            motivo: motivo || 'Actualización Plan 2027',
            anterior: oldItem,
            nuevo: payload
          });
        } else {
          const created = await Store.createRow('plan_calificacion', payload);
          await Compliance.recordAudit({
            modulo: 'calificacion',
            registroId: created.id,
            codigoRegistro: payload.codigo,
            accion: 'CREACION',
            motivo: 'Nuevo elemento en Plan 2027',
            nuevo: created
          });
        }
        document.getElementById('calificacion-modal').classList.add('hidden');
        await loadAll();
        UI.showToast('Plan 2027 guardado.', 'success');
      } catch (err) {
        UI.showToast(err.message || 'Error al guardar.', 'error');
      }
    });
    const calReopenBtn = document.getElementById('btn-cal-reopen');
    if (calReopenBtn) {
      calReopenBtn.addEventListener('click', async () => {
        const id = document.getElementById('cal-f-id').value;
        const item = modState.planCalificacion.find((x) => x.id === id);
        if (!item || !Compliance.canApproveOrReopen()) return;
        const motivo = window.prompt(`Justificación obligatoria para reabrir ${item.codigo}:`);
        if (!motivo || !motivo.trim()) return;
        await Store.updateRow('plan_calificacion', item.id, { estado: 'En Progreso', etapa_actual: 'PQ' });
        await Compliance.recordAudit({
          modulo: 'calificacion',
          registroId: item.id,
          codigoRegistro: item.codigo,
          accion: 'REAPERTURA',
          motivo: motivo.trim()
        });
        await loadAll();
        const updated = modState.planCalificacion.find((x) => x.id === item.id);
        if (updated) openCalModal(updated);
        UI.showToast(`${item.codigo} reabierto.`, 'info');
      });
    }
    document.getElementById('btn-cal-modal-close').addEventListener('click', () => document.getElementById('calificacion-modal').classList.add('hidden'));
    document.getElementById('btn-cal-modal-cancel').addEventListener('click', () => document.getElementById('calificacion-modal').classList.add('hidden'));

    // Submit Materias Primas
    document.getElementById('mp-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('mp-f-id').value;
      const payload = {
        material: document.getElementById('mp-f-material').value.trim(),
        temperatura: document.getElementById('mp-f-temp').value.trim(),
        humedad: document.getElementById('mp-f-humedad').value.trim(),
        condiciones_especiales: document.getElementById('mp-f-especiales').value.trim(),
        observaciones: document.getElementById('mp-f-obs').value.trim()
      };
      try {
        if (id) await Store.updateRow('materias_primas_condiciones', id, payload);
        else await Store.createRow('materias_primas_condiciones', payload);
        document.getElementById('mp-modal').classList.add('hidden');
        await loadAll();
        UI.showToast('Condiciones guardadas.', 'success');
      } catch (err) {
        UI.showToast(err.message || 'Error al guardar.', 'error');
      }
    });
    document.getElementById('btn-mp-modal-close').addEventListener('click', () => document.getElementById('mp-modal').classList.add('hidden'));
    document.getElementById('btn-mp-modal-cancel').addEventListener('click', () => document.getElementById('mp-modal').classList.add('hidden'));

    // Filtros & Acciones Calibración
    document.getElementById('eq-filter-search').addEventListener('input', (e) => {
      modState.filters.eqSearch = e.target.value;
      renderCalibracion();
      UI.refreshIcons();
    });
    document.getElementById('eq-filter-estado').addEventListener('change', (e) => {
      modState.filters.eqEstado = e.target.value;
      renderCalibracion();
      UI.refreshIcons();
    });
    document.getElementById('eq-filter-area').addEventListener('change', (e) => {
      modState.filters.eqArea = e.target.value;
      renderCalibracion();
      UI.refreshIcons();
    });
    const elEqAnul = document.getElementById('eq-show-anulados');
    if (elEqAnul) {
      elEqAnul.addEventListener('change', (e) => {
        modState.filters.eqShowAnulados = e.target.checked;
        renderCalibracion();
        UI.refreshIcons();
      });
    }
    document.getElementById('btn-eq-new').addEventListener('click', () => openEqModal(null));
    document.getElementById('eq-f-ultima').addEventListener('change', recalcNextCalibrationDate);
    document.getElementById('eq-f-freq').addEventListener('input', recalcNextCalibrationDate);

    document.getElementById('btn-eq-csv').addEventListener('click', () => {
      const rows = getFilteredCalibracion().map((eq) => {
        const st = D.getCalibracionStatus(eq.fecha_proximo_vencimiento);
        return [
          eq.codigo_interno, eq.nombre_equipo, eq.marca_modelo || '', eq.numero_serie || '',
          eq.area_ubicacion || '', eq.rango_medicion || '', eq.laboratorio || '',
          eq.numero_certificado || '', D.formatDate(eq.fecha_ultima_calibracion),
          eq.frecuencia_meses || 12, D.formatDate(eq.fecha_proximo_vencimiento), st.label, eq.observaciones || ''
        ];
      });
      Export.exportGenericCSV({
        filenamePrefix: 'DB_Calibracion_Equipos',
        headers: ['Codigo', 'Equipo', 'Marca/Modelo', 'Serie', 'Area', 'Rango', 'Laboratorio', 'Certificado', 'Ultima Calibracion', 'Frecuencia (m)', 'Proximo Vencimiento', 'Estado', 'Observaciones'],
        rows
      });
      UI.showToast('CSV de Metrología exportado.', 'success');
    });

    document.getElementById('btn-eq-print').addEventListener('click', () => {
      const rows = getFilteredCalibracion().map((eq) => {
        const st = D.getCalibracionStatus(eq.fecha_proximo_vencimiento);
        return [
          eq.codigo_interno, eq.nombre_equipo, eq.marca_modelo || '—', eq.area_ubicacion || '—',
          eq.laboratorio || '—', eq.numero_certificado || '—',
          D.formatDate(eq.fecha_ultima_calibracion), D.formatDate(eq.fecha_proximo_vencimiento), st.label
        ];
      });
      Export.printTableReport({
        moduleTitle: 'DB METROLOGÍA · INVENTARIO Y CALIBRACIÓN DE EQUIPOS',
        subtitle: `Total equipos mostrados: ${rows.length}`,
        columns: ['Código', 'Equipo', 'Marca/Modelo', 'Área', 'Laboratorio', 'N.º Cert.', 'Últ. Calib.', 'Próx. Venc.', 'Estado'],
        rows,
        responsable: modState.responsable,
        logoUrl: modState.logoUrl,
        docControl: Compliance.getDocControl(modState.config, 'calibracion'),
        orientation: 'landscape'
      });
    });

    document.getElementById('calibracion-tbody').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-eq-edit]');
      if (ed) {
        const item = modState.calibracion.find((x) => x.id === ed.getAttribute('data-eq-edit'));
        if (item) openEqModal(item);
        return;
      }
      const del = e.target.closest('[data-eq-del]');
      if (del) {
        const item = modState.calibracion.find((x) => x.id === del.getAttribute('data-eq-del'));
        if (item) askDelete('calibracion_equipos', item.id, `${item.codigo_interno} - ${item.nombre_equipo}`, 'calibracion', item.codigo_interno);
      }
    });

    document.getElementById('calibracion-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('eq-f-id').value;
      const payload = {
        codigo_interno: document.getElementById('eq-f-codigo').value.trim(),
        nombre_equipo: document.getElementById('eq-f-nombre').value.trim(),
        marca_modelo: document.getElementById('eq-f-marca').value.trim(),
        numero_serie: document.getElementById('eq-f-serie').value.trim(),
        area_ubicacion: document.getElementById('eq-f-area').value.trim(),
        rango_medicion: document.getElementById('eq-f-rango').value.trim(),
        laboratorio: document.getElementById('eq-f-lab').value.trim(),
        numero_certificado: document.getElementById('eq-f-cert').value.trim(),
        fecha_ultima_calibracion: document.getElementById('eq-f-ultima').value || null,
        frecuencia_meses: parseInt(document.getElementById('eq-f-freq').value, 10) || 12,
        fecha_proximo_vencimiento: document.getElementById('eq-f-prox').value || null,
        observaciones: document.getElementById('eq-f-obs').value.trim(),
        evidencias: modState.modalEvidencias.eq
      };
      const motivo = (document.getElementById('eq-f-motivo').value || '').trim();
      try {
        if (id) {
          const oldEq = modState.calibracion.find((x) => x.id === id) || null;
          await Store.updateRow('calibracion_equipos', id, payload);
          await Compliance.recordAudit({
            modulo: 'calibracion',
            registroId: id,
            codigoRegistro: payload.codigo_interno,
            accion: 'EDICION',
            motivo: motivo || 'Actualización de equipo/certificado',
            anterior: oldEq,
            nuevo: payload
          });
        } else {
          const created = await Store.createRow('calibracion_equipos', payload);
          await Compliance.recordAudit({
            modulo: 'calibracion',
            registroId: created.id,
            codigoRegistro: payload.codigo_interno,
            accion: 'CREACION',
            motivo: 'Registro de equipo en Metrología',
            nuevo: created
          });
        }
        document.getElementById('calibracion-modal').classList.add('hidden');
        await loadAll();
        UI.showToast('Equipo guardado.', 'success');
      } catch (err) {
        UI.showToast(err.message || 'Error al guardar equipo.', 'error');
      }
    });
    document.getElementById('btn-eq-modal-close').addEventListener('click', () => document.getElementById('calibracion-modal').classList.add('hidden'));
    document.getElementById('btn-eq-modal-cancel').addEventListener('click', () => document.getElementById('calibracion-modal').classList.add('hidden'));

    // Filtros & Acciones Rondas BPM/BPD
    document.getElementById('ron-filter-search').addEventListener('input', (e) => {
      modState.filters.ronSearch = e.target.value;
      renderRondas();
      UI.refreshIcons();
    });
    document.getElementById('ron-filter-area').addEventListener('change', (e) => {
      modState.filters.ronArea = e.target.value;
      renderRondas();
      UI.refreshIcons();
    });
    document.getElementById('ron-filter-resultado').addEventListener('change', (e) => {
      modState.filters.ronResultado = e.target.value;
      renderRondas();
      UI.refreshIcons();
    });
    document.getElementById('ron-filter-estado').addEventListener('change', (e) => {
      modState.filters.ronEstado = e.target.value;
      renderRondas();
      UI.refreshIcons();
    });
    const elRonAnul = document.getElementById('ron-show-anulados');
    if (elRonAnul) {
      elRonAnul.addEventListener('change', (e) => {
        modState.filters.ronShowAnulados = e.target.checked;
        renderRondas();
        UI.refreshIcons();
      });
    }
    document.getElementById('btn-ron-new').addEventListener('click', () => openRondaModal(null));

    document.getElementById('btn-ron-csv').addEventListener('click', () => {
      const rows = getFilteredRondas().map((r) => [
        r.codigo, D.formatDate(r.fecha), r.area_verificada, r.formato_revisado,
        r.resultado, r.descripcion_hallazgo || '', r.accion_correctiva || '',
        r.responsable || '', r.estado
      ]);
      Export.exportGenericCSV({
        filenamePrefix: 'DB_Rondas_Verificacion_BPM',
        headers: ['Codigo', 'Fecha', 'Area Verificada', 'Formato Revisado', 'Resultado', 'Hallazgo', 'Accion Correctiva', 'Responsable', 'Estado'],
        rows
      });
      UI.showToast('CSV de Rondas exportado.', 'success');
    });

    document.getElementById('btn-ron-print').addEventListener('click', () => {
      const rows = getFilteredRondas().map((r) => [
        r.codigo, D.formatDate(r.fecha), r.area_verificada, r.formato_revisado,
        r.resultado, r.descripcion_hallazgo || '—', r.accion_correctiva || '—',
        r.responsable || '—', r.estado
      ]);
      Export.printTableReport({
        moduleTitle: 'DB CALIDAD · RONDAS DE VERIFICACIÓN DE REGISTROS (BPM/BPD)',
        subtitle: `Total rondas mostradas: ${rows.length}`,
        columns: ['Código', 'Fecha', 'Área', 'Formato Revisado', 'Resultado', 'Hallazgo', 'Acción Correctiva', 'Responsable', 'Estado'],
        rows,
        responsable: modState.responsable,
        logoUrl: modState.logoUrl,
        docControl: Compliance.getDocControl(modState.config, 'rondas_bpm'),
        orientation: 'landscape'
      });
    });

    document.getElementById('rondas-tbody').addEventListener('click', (e) => {
      const ed = e.target.closest('[data-ron-edit]');
      if (ed) {
        const item = modState.rondas.find((x) => x.id === ed.getAttribute('data-ron-edit'));
        if (item) openRondaModal(item);
        return;
      }
      const del = e.target.closest('[data-ron-del]');
      if (del) {
        const item = modState.rondas.find((x) => x.id === del.getAttribute('data-ron-del'));
        if (item) askDelete('rondas_verificacion', item.id, `${item.codigo} - ${item.area_verificada}`, 'rondas', item.codigo);
      }
    });

    document.getElementById('ronda-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('ron-f-id').value;
      const payload = {
        codigo: document.getElementById('ron-f-codigo').value.trim(),
        fecha: document.getElementById('ron-f-fecha').value,
        area_verificada: document.getElementById('ron-f-area').value,
        formato_revisado: document.getElementById('ron-f-formato').value.trim(),
        resultado: document.getElementById('ron-f-resultado').value,
        descripcion_hallazgo: document.getElementById('ron-f-hallazgo').value.trim(),
        accion_correctiva: document.getElementById('ron-f-accion').value.trim(),
        responsable: document.getElementById('ron-f-resp').value.trim(),
        estado: document.getElementById('ron-f-estado').value,
        causa_raiz: document.getElementById('ron-f-causa-raiz').value.trim(),
        capa_responsable: document.getElementById('ron-f-capa-resp').value.trim(),
        capa_fecha_compromiso: document.getElementById('ron-f-capa-fecha').value || null,
        eficacia_verificada: document.getElementById('ron-f-eficacia-ok').checked,
        eficacia_notas: document.getElementById('ron-f-eficacia-notas').value.trim(),
        evidencias: modState.modalEvidencias.ron
      };
      if (payload.estado === 'Cerrado' && payload.resultado === 'No cumple' && !payload.causa_raiz) {
        UI.showToast('Para cerrar una ronda "No cumple" debes registrar la Causa Raíz (ISO 9001).', 'error');
        return;
      }
      const motivo = (document.getElementById('ron-f-motivo').value || '').trim();
      try {
        if (id) {
          const oldRon = modState.rondas.find((x) => x.id === id) || null;
          await Store.updateRow('rondas_verificacion', id, payload);
          await Compliance.recordAudit({
            modulo: 'rondas',
            registroId: id,
            codigoRegistro: payload.codigo,
            accion: 'EDICION',
            motivo: motivo || 'Actualización de ronda BPM/BPD',
            anterior: oldRon,
            nuevo: payload
          });
        } else {
          const created = await Store.createRow('rondas_verificacion', payload);
          await Compliance.recordAudit({
            modulo: 'rondas',
            registroId: created.id,
            codigoRegistro: payload.codigo,
            accion: 'CREACION',
            motivo: 'Registro de ronda BPM/BPD',
            nuevo: created
          });
        }
        document.getElementById('ronda-modal').classList.add('hidden');
        await loadAll();
        UI.showToast('Ronda de verificación guardada.', 'success');
      } catch (err) {
        UI.showToast(err.message || 'Error al guardar ronda.', 'error');
      }
    });
    const ronReopenBtn = document.getElementById('btn-ron-reopen');
    if (ronReopenBtn) {
      ronReopenBtn.addEventListener('click', async () => {
        const id = document.getElementById('ron-f-id').value;
        const item = modState.rondas.find((x) => x.id === id);
        if (!item || !Compliance.canApproveOrReopen()) return;
        const motivo = window.prompt(`Justificación obligatoria para reabrir ${item.codigo}:`);
        if (!motivo || !motivo.trim()) return;
        await Store.updateRow('rondas_verificacion', item.id, { estado: 'En seguimiento' });
        await Compliance.recordAudit({
          modulo: 'rondas',
          registroId: item.id,
          codigoRegistro: item.codigo,
          accion: 'REAPERTURA',
          motivo: motivo.trim()
        });
        await loadAll();
        const updated = modState.rondas.find((x) => x.id === item.id);
        if (updated) openRondaModal(updated);
        UI.showToast(`${item.codigo} reabierto.`, 'info');
      });
    }
    document.getElementById('btn-ron-modal-close').addEventListener('click', () => document.getElementById('ronda-modal').classList.add('hidden'));
    document.getElementById('btn-ron-modal-cancel').addEventListener('click', () => document.getElementById('ronda-modal').classList.add('hidden'));
  }

  async function confirmPendingDelete(motivo) {
    if (!modState.pendingDelete) return false;
    const { table, id, modulo, codigo } = modState.pendingDelete;
    modState.pendingDelete = null;
    if (table === 'materias_primas_condiciones') {
      await Store.deleteRow(table, id);
    } else {
      await Store.voidRow(table, id, {
        motivo: motivo || 'Anulado por Calidad',
        anulado_por: modState.profile.nombre_completo
      });
    }
    await Compliance.recordAudit({
      modulo: modulo || table,
      registroId: id,
      codigoRegistro: codigo || id,
      accion: 'ANULACION',
      motivo: motivo || 'Anulación de registro'
    });
    await loadAll();
    UI.showToast('Registro anulado y registrado en auditoría.', 'info');
    return true;
  }

  function hasPendingDelete() {
    return Boolean(modState.pendingDelete);
  }

  function clearPendingDelete() {
    modState.pendingDelete = null;
  }

  function closeAllModals() {
    ['calificacion-modal', 'mp-modal', 'calibracion-modal', 'ronda-modal'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.classList.add('hidden');
    });
  }

  return {
    setContext,
    loadAll,
    renderAll,
    bindEvents,
    confirmPendingDelete,
    hasPendingDelete,
    clearPendingDelete,
    closeAllModals
  };
})();
