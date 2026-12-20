/**
 * Renderizado de interfaz: Logo, KPIs, Alerta de Lote, Matriz, Kanban, Modales y Toasts.
 */
window.GENIACARE_UI = (function () {
  const D = window.GENIACARE_DEFAULTS;

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function showToast(message, type) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const colors = {
      success: 'bg-teal-700 text-white border-teal-800',
      error: 'bg-red-600 text-white border-red-700',
      info: 'bg-[#0B4F8A] text-white border-[#073660]'
    };
    const cls = colors[type] || colors.info;
    const el = document.createElement('div');
    el.className = `${cls} border shadow-lg rounded-lg px-4 py-2.5 text-sm font-medium flex items-center gap-2 transition-all duration-200 max-w-sm`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 220);
    }, 3200);
  }

  function renderLogo(containerEl, logoUrl, compact) {
    if (!containerEl) return;
    const cleanUrl = (logoUrl || '').trim();
    const size = compact ? 'h-9 w-9' : 'h-11 w-11';
    const titleSize = compact ? 'text-lg' : 'text-2xl';
    const fallbackHtml = `
      <div class="flex items-center gap-2.5">
        <div class="${size} rounded-xl bg-[#0B4F8A] flex items-center justify-center shadow-sm shrink-0 relative">
          <svg class="w-6 h-6 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          <span class="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-teal-500 border-2 border-white"></span>
        </div>
        <div class="leading-tight">
          <div class="${titleSize} font-extrabold tracking-tight text-[#0B4F8A]">GENIACARE</div>
          <div class="text-[11px] font-medium text-teal-700">Gestión y Matriz de Reclamos</div>
        </div>
      </div>`;

    if (!cleanUrl) {
      containerEl.innerHTML = fallbackHtml;
      return;
    }

    containerEl.innerHTML = `
      <div class="flex items-center gap-2.5">
        <img src="${D.escapeHtml(cleanUrl)}" alt="Geniacare" class="${compact ? 'h-9' : 'h-11'} max-w-[170px] object-contain"
             onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" />
        <div style="display:none">${fallbackHtml}</div>
      </div>`;
  }

  function computeRepeatedLots(reclamos) {
    const map = {};
    (reclamos || []).forEach((r) => {
      const lot = (r.numero_lote || '').trim().toUpperCase();
      if (!lot) return;
      if (!map[lot]) {
        map[lot] = { lot, count: 0, producto: r.producto };
      }
      map[lot].count += 1;
    });
    return Object.values(map).filter((item) => item.count >= 2);
  }

  function renderDashboard(reclamos, activeQuickFilter, activeLotFilter) {
    const openCases = reclamos.filter((r) => !D.isClosedState(r.estado));
    const urgentCases = openCases.filter((r) => D.getSlaStatus(r.fecha_limite, r.estado).isUrgent);
    const waitingQuality = reclamos.filter((r) => r.estado === 'Esperando Planta/Calidad');

    const now = new Date();
    const curMonth = now.getMonth();
    const curYear = now.getFullYear();
    const closedThisMonth = reclamos.filter((r) => {
      if (r.estado !== 'Cerrado') return false;
      const d = new Date(r.updated_at || r.fecha_ingreso);
      return !Number.isNaN(d.getTime()) && d.getMonth() === curMonth && d.getFullYear() === curYear;
    });

    const elOpen = document.getElementById('kpi-open');
    const elUrgent = document.getElementById('kpi-urgent');
    const elQuality = document.getElementById('kpi-quality');
    const elClosed = document.getElementById('kpi-closed');

    if (elOpen) elOpen.textContent = openCases.length;
    if (elUrgent) elUrgent.textContent = urgentCases.length;
    if (elQuality) elQuality.textContent = waitingQuality.length;
    if (elClosed) elClosed.textContent = closedThisMonth.length;

    const cardUrgent = document.getElementById('kpi-card-urgent');
    if (cardUrgent) {
      if (urgentCases.length > 0) {
        cardUrgent.classList.add('bg-red-50/90', 'border-red-200');
        cardUrgent.classList.remove('bg-white', 'border-slate-200');
      } else {
        cardUrgent.classList.remove('bg-red-50/90', 'border-red-200');
        cardUrgent.classList.add('bg-white', 'border-slate-200');
      }
      cardUrgent.classList.toggle('ring-2', activeQuickFilter === 'urgent');
      cardUrgent.classList.toggle('ring-red-400', activeQuickFilter === 'urgent');
    }

    const cardOpen = document.getElementById('kpi-card-open');
    if (cardOpen) {
      cardOpen.classList.toggle('ring-2', activeQuickFilter === 'open');
      cardOpen.classList.toggle('ring-[#0B4F8A]', activeQuickFilter === 'open');
    }

    const cardQuality = document.getElementById('kpi-card-quality');
    if (cardQuality) {
      cardQuality.classList.toggle('ring-2', activeQuickFilter === 'quality');
      cardQuality.classList.toggle('ring-amber-400', activeQuickFilter === 'quality');
    }

    // Alerta de Lote
    const repeatedLots = computeRepeatedLots(reclamos);
    const alertBanner = document.getElementById('lote-alert-banner');
    const alertPills = document.getElementById('lote-alert-pills');
    if (alertBanner && alertPills) {
      if (repeatedLots.length === 0) {
        alertBanner.classList.add('hidden');
        alertPills.innerHTML = '';
      } else {
        alertBanner.classList.remove('hidden');
        alertPills.innerHTML = repeatedLots
          .map((item) => {
            const isSelected = activeLotFilter === item.lot;
            const activeCls = isSelected
              ? 'bg-red-700 text-white border-red-800'
              : 'bg-white text-red-800 border-red-300 hover:bg-red-100';
            return `<button type="button" data-lot-filter="${D.escapeHtml(item.lot)}"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${activeCls}">
              <span>Lote ${D.escapeHtml(item.lot)}</span>
              <span class="px-1.5 py-0.2 rounded-full bg-red-600/15 text-[11px]">${item.count} casos</span>
            </button>`;
          })
          .join('');
      }
    }

    return repeatedLots;
  }

  function renderMatriz(reclamos, repeatedLots) {
    const container = document.getElementById('workspace-container');
    if (!container) return;

    const repeatedSet = new Set((repeatedLots || []).map((l) => l.lot));

    if (!reclamos.length) {
      container.innerHTML = `
        <div class="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <div class="mx-auto w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-3">
            <i data-lucide="clipboard-list" class="w-6 h-6"></i>
          </div>
          <h3 class="text-base font-semibold text-slate-800">No hay reclamos que coincidan</h3>
          <p class="text-sm text-slate-500 mt-1">Ajusta los filtros de búsqueda o registra un nuevo reclamo.</p>
        </div>`;
      refreshIcons();
      return;
    }

    const rows = reclamos
      .map((r) => {
        const dias = D.calcDiasAbiertos(r.fecha_ingreso, r.estado, r.updated_at);
        const sla = D.getSlaStatus(r.fecha_limite, r.estado);
        const prioMeta = D.getPrioridadMeta(r.prioridad);
        const estMeta = D.getEstadoMeta(r.estado);
        const isRepeatedLot = repeatedSet.has((r.numero_lote || '').trim().toUpperCase());
        const rowHighlight = sla.isUrgent ? 'bg-red-50/40 hover:bg-red-50/70' : 'hover:bg-slate-50';

        return `
          <tr class="${rowHighlight} border-b border-slate-100 transition-colors">
            <td class="px-3.5 py-3 whitespace-nowrap">
              <button type="button" data-action="edit" data-id="${D.escapeHtml(r.id)}"
                class="font-bold text-[#0B4F8A] hover:underline text-left">
                ${D.escapeHtml(r.id_caso)}
              </button>
              <div class="text-[11px] text-slate-400">${D.escapeHtml(r.canal_ingreso)}</div>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap text-xs">
              <div class="text-slate-700 font-medium">${D.escapeHtml(D.formatDate(r.fecha_ingreso))}</div>
              <div class="${sla.isUrgent ? 'text-red-600 font-semibold' : 'text-slate-500'}">
                SLA: ${D.escapeHtml(D.formatDate(r.fecha_limite))}
                ${sla.isUrgent ? `• ${D.escapeHtml(sla.label)}` : ''}
              </div>
            </td>
            <td class="px-3.5 py-3 max-w-[200px]">
              <div class="font-semibold text-slate-800 truncate" title="${D.escapeHtml(r.cliente_nombre)}">
                ${D.escapeHtml(r.cliente_nombre)}
              </div>
              <div class="text-xs text-slate-500 truncate">${D.escapeHtml(r.cliente_contacto || 'Sin contacto')}</div>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <div class="font-medium text-slate-800">${D.escapeHtml(r.producto)}</div>
              <div class="flex items-center gap-1.5 mt-0.5">
                <span class="text-xs font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                  ${D.escapeHtml(r.numero_lote)}
                </span>
                ${
                  isRepeatedLot
                    ? '<span title="Lote repetido en 2 o más reclamos" class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-200">Lote repetido</span>'
                    : ''
                }
              </div>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap text-xs text-slate-600">
              <div>${D.escapeHtml(r.categoria)}</div>
              <div class="text-slate-400">${D.escapeHtml(r.cantidad_afectada || '—')}</div>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <span class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${prioMeta.badgeClass}">
                ${D.escapeHtml(r.prioridad)}
              </span>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap">
              <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${estMeta.badgeClass}">
                ${D.escapeHtml(r.estado)}
              </span>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap text-center">
              <span class="inline-flex items-center justify-center min-w-[36px] px-2 py-0.5 rounded-md text-xs font-bold ${
                dias >= 7 && !D.isClosedState(r.estado)
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-slate-100 text-slate-700'
              }">
                ${dias}d
              </span>
            </td>
            <td class="px-3.5 py-3 whitespace-nowrap text-right">
              <div class="inline-flex items-center gap-1">
                <button type="button" data-action="edit" data-id="${D.escapeHtml(r.id)}" title="Ver / Editar"
                  class="p-1.5 rounded-lg text-slate-600 hover:text-[#0B4F8A] hover:bg-blue-50 transition">
                  <i data-lucide="pencil" class="w-4 h-4"></i>
                </button>
                <button type="button" data-action="copy" data-id="${D.escapeHtml(r.id)}" title="Copiar resumen WhatsApp/Correo"
                  class="p-1.5 rounded-lg text-slate-600 hover:text-teal-700 hover:bg-teal-50 transition">
                  <i data-lucide="copy" class="w-4 h-4"></i>
                </button>
                <button type="button" data-action="print" data-id="${D.escapeHtml(r.id)}" title="Imprimir Ficha del Reclamo"
                  class="p-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition">
                  <i data-lucide="printer" class="w-4 h-4"></i>
                </button>
                <button type="button" data-action="delete" data-id="${D.escapeHtml(r.id)}" title="Eliminar"
                  class="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition">
                  <i data-lucide="trash-2" class="w-4 h-4"></i>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-sm text-left border-collapse">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th class="px-3.5 py-3">Caso</th>
                <th class="px-3.5 py-3">Ingreso / SLA</th>
                <th class="px-3.5 py-3">Cliente</th>
                <th class="px-3.5 py-3">Producto y Lote</th>
                <th class="px-3.5 py-3">Categoría / Cant.</th>
                <th class="px-3.5 py-3">Prioridad</th>
                <th class="px-3.5 py-3">Estado</th>
                <th class="px-3.5 py-3 text-center">Días</th>
                <th class="px-3.5 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `;
    refreshIcons();
  }

  function renderKanban(reclamos, repeatedLots) {
    const container = document.getElementById('workspace-container');
    if (!container) return;
    const repeatedSet = new Set((repeatedLots || []).map((l) => l.lot));

    const columnsHtml = D.ESTADOS.map((est) => {
      const colItems = reclamos.filter((r) => r.estado === est.value);
      const cardsHtml = colItems
        .map((r) => {
          const dias = D.calcDiasAbiertos(r.fecha_ingreso, r.estado, r.updated_at);
          const sla = D.getSlaStatus(r.fecha_limite, r.estado);
          const prioMeta = D.getPrioridadMeta(r.prioridad);
          const isRep = repeatedSet.has((r.numero_lote || '').trim().toUpperCase());

          const statusOptions = D.ESTADOS.map(
            (opt) =>
              `<option value="${D.escapeHtml(opt.value)}" ${opt.value === r.estado ? 'selected' : ''}>${D.escapeHtml(opt.value)}</option>`
          ).join('');

          return `
            <div class="kanban-card bg-white border ${sla.isUrgent ? 'border-red-300' : 'border-slate-200'} rounded-lg p-3 shadow-xs"
                 draggable="true" data-card-id="${D.escapeHtml(r.id)}">
              <div class="flex items-center justify-between gap-2 mb-1.5">
                <button type="button" data-action="edit" data-id="${D.escapeHtml(r.id)}"
                  class="text-xs font-bold text-[#0B4F8A] hover:underline">
                  ${D.escapeHtml(r.id_caso)}
                </button>
                <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold ${prioMeta.badgeClass}">
                  ${D.escapeHtml(r.prioridad)}
                </span>
              </div>
              <div class="text-sm font-semibold text-slate-800 leading-snug mb-1 cursor-pointer"
                   data-action="edit" data-id="${D.escapeHtml(r.id)}">
                ${D.escapeHtml(r.cliente_nombre)}
              </div>
              <div class="text-xs text-slate-600 mb-2">
                ${D.escapeHtml(r.producto)} &bull;
                <span class="font-mono bg-slate-100 px-1 rounded">${D.escapeHtml(r.numero_lote)}</span>
                ${isRep ? '<span class="ml-1 text-[10px] font-bold text-red-700">(! Lote)</span>' : ''}
              </div>
              <div class="flex items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100">
                <span class="${sla.isUrgent ? 'text-red-600 font-semibold' : ''}">
                  ${sla.isUrgent ? D.escapeHtml(sla.label) : `SLA ${D.escapeHtml(D.formatDate(r.fecha_limite))}`}
                </span>
                <span class="font-semibold text-slate-600">${dias}d</span>
              </div>
              <div class="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <select data-kanban-status="${D.escapeHtml(r.id)}"
                  class="text-[11px] bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-slate-700 w-full focus:outline-none focus:border-[#0B4F8A]">
                  ${statusOptions}
                </select>
                <button type="button" data-action="edit" data-id="${D.escapeHtml(r.id)}" title="Abrir detalle"
                  class="p-1 text-slate-500 hover:text-[#0B4F8A]">
                  <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
                </button>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="kanban-column" data-kanban-col="${D.escapeHtml(est.value)}">
          <div class="px-3 py-2.5 border-b border-slate-200/80 flex items-center justify-between bg-slate-100/80 rounded-t-xl">
            <div class="flex items-center gap-2">
              <span class="w-2.5 h-2.5 rounded-full" style="background-color:${est.colorDot}"></span>
              <span class="text-xs font-bold text-slate-700 uppercase tracking-wide">${D.escapeHtml(est.value)}</span>
            </div>
            <span class="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200">
              ${colItems.length}
            </span>
          </div>
          <div class="kanban-cards">
            ${cardsHtml || '<div class="text-xs text-slate-400 text-center py-6">Sin casos</div>'}
          </div>
        </div>
      `;
    }).join('');

    container.innerHTML = `<div class="kanban-board">${columnsHtml}</div>`;
    refreshIcons();
  }

  function populateSelectOptions(selectEl, options, selectedValue, includeAllLabel) {
    if (!selectEl) return;
    const list = Array.isArray(options) ? [...options] : [];
    if (selectedValue && !list.includes(selectedValue)) {
      list.push(selectedValue);
    }
    let html = '';
    if (includeAllLabel) {
      html += `<option value="">${D.escapeHtml(includeAllLabel)}</option>`;
    }
    html += list
      .map(
        (opt) =>
          `<option value="${D.escapeHtml(opt)}" ${opt === selectedValue ? 'selected' : ''}>${D.escapeHtml(opt)}</option>`
      )
      .join('');
    selectEl.innerHTML = html;
  }

  function splitCantidad(cantidadStr, unidades) {
    const raw = (cantidadStr || '').trim();
    if (!raw) return { valor: '', unidad: (unidades && unidades[0]) || 'Cajas' };
    const match = raw.match(/^([\d.,]+)\s*(.*)$/);
    if (match) {
      return {
        valor: match[1],
        unidad: match[2].trim() || (unidades && unidades[0]) || 'Cajas'
      };
    }
    return { valor: '', unidad: raw };
  }

  function openReclamoModal(reclamo, config, nextSuggestedId) {
    const modal = document.getElementById('reclamo-modal');
    const title = document.getElementById('reclamo-modal-title');
    const deleteBtn = document.getElementById('btn-modal-delete');
    const printBtn = document.getElementById('btn-modal-print');
    const copyBtn = document.getElementById('btn-modal-copy');

    const isEdit = Boolean(reclamo && reclamo.id);
    title.textContent = isEdit ? `Editar Reclamo ${reclamo.id_caso}` : 'Registrar Nuevo Reclamo';
    deleteBtn.classList.toggle('hidden', !isEdit);
    printBtn.classList.toggle('hidden', !isEdit);
    copyBtn.classList.toggle('hidden', !isEdit);

    document.getElementById('f-id').value = isEdit ? reclamo.id : '';
    document.getElementById('f-id-caso').value = isEdit ? reclamo.id_caso : nextSuggestedId;
    document.getElementById('f-fecha-ingreso').value = D.toLocalDatetimeInputValue(
      isEdit ? reclamo.fecha_ingreso : new Date().toISOString()
    );

    const defaultLimit = new Date();
    defaultLimit.setDate(defaultLimit.getDate() + 3);
    const defaultLimitStr = defaultLimit.toISOString().slice(0, 10);

    document.getElementById('f-fecha-limite').value = isEdit
      ? (reclamo.fecha_limite || '').slice(0, 10)
      : defaultLimitStr;
    document.getElementById('f-cliente-nombre').value = isEdit ? reclamo.cliente_nombre || '' : '';
    document.getElementById('f-cliente-contacto').value = isEdit ? reclamo.cliente_contacto || '' : '';

    populateSelectOptions(
      document.getElementById('f-canal'),
      config.canales,
      isEdit ? reclamo.canal_ingreso : config.canales[0]
    );
    populateSelectOptions(
      document.getElementById('f-producto'),
      config.productos,
      isEdit ? reclamo.producto : config.productos[0]
    );
    populateSelectOptions(
      document.getElementById('f-categoria'),
      config.categorias,
      isEdit ? reclamo.categoria : config.categorias[0]
    );
    populateSelectOptions(
      document.getElementById('f-prioridad'),
      D.PRIORIDADES.map((p) => p.value),
      isEdit ? reclamo.prioridad : 'Media'
    );
    populateSelectOptions(
      document.getElementById('f-estado'),
      D.ESTADOS.map((e) => e.value),
      isEdit ? reclamo.estado : 'Nuevo'
    );
    populateSelectOptions(
      document.getElementById('f-resolucion'),
      config.resoluciones,
      isEdit ? reclamo.resolucion_final || 'Pendiente' : 'Pendiente'
    );

    const cant = splitCantidad(isEdit ? reclamo.cantidad_afectada : '', config.unidades);
    document.getElementById('f-cantidad-valor').value = cant.valor;
    populateSelectOptions(document.getElementById('f-cantidad-unidad'), config.unidades, cant.unidad);

    document.getElementById('f-numero-lote').value = isEdit ? reclamo.numero_lote || '' : '';
    document.getElementById('f-fecha-vencimiento').value = isEdit
      ? (reclamo.fecha_vencimiento_lote || '').slice(0, 10)
      : '';
    document.getElementById('f-descripcion').value = isEdit ? reclamo.descripcion_reclamo || '' : '';
    document.getElementById('f-notas').value = isEdit ? reclamo.notas_internas || '' : '';

    modal.classList.remove('hidden');
    refreshIcons();
  }

  function closeReclamoModal() {
    document.getElementById('reclamo-modal').classList.add('hidden');
  }

  function renderConfigListSection(key, label, items) {
    const chips = (items || [])
      .map(
        (item, idx) => `
        <div class="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-medium text-slate-800">
          <span>${D.escapeHtml(item)}</span>
          <button type="button" data-cfg-remove="${D.escapeHtml(key)}" data-cfg-idx="${idx}"
            class="text-slate-400 hover:text-red-600 transition" title="Quitar opción">
            <i data-lucide="x" class="w-3.5 h-3.5"></i>
          </button>
        </div>`
      )
      .join('');

    return `
      <div class="border border-slate-200 rounded-xl p-3.5 bg-slate-50/50">
        <div class="text-xs font-bold uppercase tracking-wide text-[#0B4F8A] mb-2">${D.escapeHtml(label)}</div>
        <div class="flex flex-wrap gap-1.5 mb-2.5">${chips || '<span class="text-xs text-slate-400">Sin opciones</span>'}</div>
        <div class="flex gap-2">
          <input type="text" data-cfg-input="${D.escapeHtml(key)}" placeholder="Agregar nueva opción..."
            class="flex-1 text-xs bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0B4F8A]" />
          <button type="button" data-cfg-add="${D.escapeHtml(key)}"
            class="px-3 py-1.5 rounded-lg bg-[#0B4F8A] hover:bg-[#073660] text-white text-xs font-semibold transition">
            Agregar
          </button>
        </div>
      </div>
    `;
  }

  function openConfigModal(draftConfig, isDemoMode) {
    const modal = document.getElementById('config-modal');
    const body = document.getElementById('config-lists-container');
    const logoInput = document.getElementById('cfg-logo-url');
    const resetDemoBtn = document.getElementById('btn-reset-demo');

    if (logoInput) {
      logoInput.value = (draftConfig.branding && draftConfig.branding.logoUrl) || '';
    }
    if (resetDemoBtn) {
      resetDemoBtn.classList.toggle('hidden', !isDemoMode);
    }

    const sections = [
      { key: 'productos', label: 'Productos Geniacare' },
      { key: 'canales', label: 'Canales de Ingreso' },
      { key: 'categorias', label: 'Categorías de Reclamo' },
      { key: 'resoluciones', label: 'Tipos de Resolución Final' },
      { key: 'unidades', label: 'Unidades de Medida' }
    ];

    body.innerHTML = sections
      .map((s) => renderConfigListSection(s.key, s.label, draftConfig[s.key]))
      .join('');

    modal.classList.remove('hidden');
    refreshIcons();
  }

  function closeConfigModal() {
    document.getElementById('config-modal').classList.add('hidden');
  }

  return {
    refreshIcons,
    showToast,
    renderLogo,
    renderDashboard,
    renderMatriz,
    renderKanban,
    populateSelectOptions,
    openReclamoModal,
    closeReclamoModal,
    openConfigModal,
    closeConfigModal
  };
})();
