/**
 * Valores por defecto, constantes de flujo y utilidades de fecha/formato.
 */
window.GENIACARE_DEFAULTS = (function () {
  const DEFAULT_LISTS = {
    productos: ['Venda de Yeso', 'Guata', 'Mentol', 'Otro'],
    canales: ['WhatsApp', 'Correo', 'Teléfono', 'Representante de Ventas'],
    categorias: [
      'Calidad de Producto',
      'Empaque/Etiquetado',
      'Logística/Despacho',
      'Facturación'
    ],
    resoluciones: [
      'Pendiente',
      'Reposición',
      'Nota de crédito',
      'Descuento',
      'Retiro de lote',
      'No procede'
    ],
    unidades: ['Cajas', 'Unidades', 'Docenas', 'Paquetes'],
    branding: {
      logoUrl: ''
    }
  };

  const PRIORIDADES = [
    { value: 'Crítica', badgeClass: 'badge-prioridad-critica', weight: 4 },
    { value: 'Alta', badgeClass: 'badge-prioridad-alta', weight: 3 },
    { value: 'Media', badgeClass: 'badge-prioridad-media', weight: 2 },
    { value: 'Baja', badgeClass: 'badge-prioridad-baja', weight: 1 }
  ];

  const ESTADOS = [
    { value: 'Nuevo', badgeClass: 'badge-estado-nuevo', colorDot: '#2563eb' },
    { value: 'En Revisión', badgeClass: 'badge-estado-revision', colorDot: '#7c3aed' },
    { value: 'Esperando Planta/Calidad', badgeClass: 'badge-estado-planta', colorDot: '#d97706' },
    { value: 'Esperando Cliente', badgeClass: 'badge-estado-cliente', colorDot: '#0891b2' },
    { value: 'Resolución Aprobada', badgeClass: 'badge-estado-aprobada', colorDot: '#0d9488' },
    { value: 'Cerrado', badgeClass: 'badge-estado-cerrado', colorDot: '#16a34a' },
    { value: 'Rechazado', badgeClass: 'badge-estado-rechazado', colorDot: '#64748b' }
  ];

  const CLOSED_STATES = ['Cerrado', 'Rechazado'];

  function daysOffsetIso(daysOffset, hour) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    if (typeof hour === 'number') {
      d.setHours(hour, 15, 0, 0);
    }
    return d.toISOString();
  }

  function daysOffsetDateOnly(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }

  function buildDemoReclamos() {
    const year = new Date().getFullYear();
    return [
      {
        id: 'demo-1',
        id_caso: `GC-${year}-001`,
        fecha_ingreso: daysOffsetIso(-6, 9),
        fecha_limite: daysOffsetDateOnly(-1), // Atrasado
        cliente_nombre: 'Farmacia Salud Integral C.A.',
        cliente_contacto: '0414-5550192 / compras@saludintegral.ve',
        canal_ingreso: 'WhatsApp',
        producto: 'Venda de Yeso',
        numero_lote: 'GY-2026-0412',
        fecha_vencimiento_lote: '2028-04-30',
        cantidad_afectada: '12 Cajas',
        categoria: 'Calidad de Producto',
        prioridad: 'Crítica',
        estado: 'Esperando Planta/Calidad',
        descripcion_reclamo: 'El cliente reporta fraguado lento en 3 cajas de Venda de Yeso 15cm del lote GY-2026-0412.',
        notas_internas: 'Se solicitaron muestras fotográficas y muestra física al representante. Enviado a Control de Calidad.',
        resolucion_final: 'Pendiente',
        created_at: daysOffsetIso(-6, 9),
        updated_at: daysOffsetIso(-1, 14)
      },
      {
        id: 'demo-2',
        id_caso: `GC-${year}-002`,
        fecha_ingreso: daysOffsetIso(-4, 11),
        fecha_limite: daysOffsetDateOnly(0), // Vence hoy
        cliente_nombre: 'Droguería Central Los Andes',
        cliente_contacto: '0212-5558831 / reclamos@drogueriacentral.com',
        canal_ingreso: 'Correo',
        producto: 'Venda de Yeso',
        numero_lote: 'GY-2026-0412', // Lote repetido para activar Alerta de Lote
        fecha_vencimiento_lote: '2028-04-30',
        cantidad_afectada: '8 Cajas',
        categoria: 'Calidad de Producto',
        prioridad: 'Alta',
        estado: 'En Revisión',
        descripcion_reclamo: 'Desprendimiento excesivo de polvo de yeso al humedecer la venda en área de traumatología.',
        notas_internas: 'Coincide con lote GY-2026-0412 del caso 001. Se notificó a Planta para revisión de lote completo.',
        resolucion_final: 'Pendiente',
        created_at: daysOffsetIso(-4, 11),
        updated_at: daysOffsetIso(-1, 16)
      },
      {
        id: 'demo-3',
        id_caso: `GC-${year}-003`,
        fecha_ingreso: daysOffsetIso(-3, 15),
        fecha_limite: daysOffsetDateOnly(3),
        cliente_nombre: 'Clínica Santa María',
        cliente_contacto: '0412-5554410 / almacen@clinicasantamaria.ve',
        canal_ingreso: 'Representante de Ventas',
        producto: 'Guata',
        numero_lote: 'GO-2026-0198',
        fecha_vencimiento_lote: '2029-01-15',
        cantidad_afectada: '20 Paquetes',
        categoria: 'Empaque/Etiquetado',
        prioridad: 'Media',
        estado: 'Esperando Cliente',
        descripcion_reclamo: 'Etiqueta externa de bulto indica 10cm pero el contenido interno corresponde a guata ortopédica de 15cm.',
        notas_internas: 'Se ofreció cambio directo o mantener el producto con ajuste en factura. Esperando confirmación de almacén.',
        resolucion_final: 'Reposición',
        created_at: daysOffsetIso(-3, 15),
        updated_at: daysOffsetIso(-1, 10)
      },
      {
        id: 'demo-4',
        id_caso: `GC-${year}-004`,
        fecha_ingreso: daysOffsetIso(-1, 10),
        fecha_limite: daysOffsetDateOnly(5),
        cliente_nombre: 'Farmacia El Bienestar',
        cliente_contacto: '0424-5557720',
        canal_ingreso: 'Teléfono',
        producto: 'Mentol',
        numero_lote: 'MD-2026-0805',
        fecha_vencimiento_lote: '2027-11-30',
        cantidad_afectada: '4 Docenas',
        categoria: 'Logística/Despacho',
        prioridad: 'Media',
        estado: 'Nuevo',
        descripcion_reclamo: 'Pedido facturado con 10 docenas de Mentol, pero en el despacho físico solo llegaron 6 docenas.',
        notas_internas: 'Pendiente validar guía de despacho con logística.',
        resolucion_final: 'Pendiente',
        created_at: daysOffsetIso(-1, 10),
        updated_at: daysOffsetIso(-1, 10)
      },
      {
        id: 'demo-5',
        id_caso: `GC-${year}-005`,
        fecha_ingreso: daysOffsetIso(-9, 8),
        fecha_limite: daysOffsetDateOnly(-2),
        cliente_nombre: 'Inversiones Médicas Oriente',
        cliente_contacto: 'gerencia@medicasoriente.com',
        canal_ingreso: 'Correo',
        producto: 'Guata',
        numero_lote: 'GO-2026-0110',
        fecha_vencimiento_lote: '2028-09-20',
        cantidad_afectada: '15 Cajas',
        categoria: 'Facturación',
        prioridad: 'Baja',
        estado: 'Resolución Aprobada',
        descripcion_reclamo: 'Diferencia de precio unitario aplicado respecto a la cotización aprobada #QT-884.',
        notas_internas: 'Administración aprobó nota de crédito por la diferencia.',
        resolucion_final: 'Nota de crédito',
        created_at: daysOffsetIso(-9, 8),
        updated_at: daysOffsetIso(-1, 12)
      },
      {
        id: 'demo-6',
        id_caso: `GC-${year}-006`,
        fecha_ingreso: daysOffsetIso(-12, 13),
        fecha_limite: daysOffsetDateOnly(-4),
        cliente_nombre: 'Farmacia La Concordia',
        cliente_contacto: '0416-5553309',
        canal_ingreso: 'WhatsApp',
        producto: 'Mentol',
        numero_lote: 'MD-2026-0721',
        fecha_vencimiento_lote: '2027-08-15',
        cantidad_afectada: '6 Unidades',
        categoria: 'Empaque/Etiquetado',
        prioridad: 'Baja',
        estado: 'Cerrado',
        descripcion_reclamo: 'Seis envases presentaron tapa ligeramente floja por vibración en transporte.',
        notas_internas: 'Reposición entregada con pedido semanal y firmada conforme por el cliente.',
        resolucion_final: 'Reposición',
        created_at: daysOffsetIso(-12, 13),
        updated_at: daysOffsetIso(-2, 17)
      }
    ];
  }

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isClosedState(estado) {
    return CLOSED_STATES.includes(estado);
  }

  function calcDiasAbiertos(fechaIngreso, estado, updatedAt) {
    if (!fechaIngreso) return 0;
    const start = new Date(fechaIngreso);
    if (Number.isNaN(start.getTime())) return 0;
    const end = isClosedState(estado) && updatedAt ? new Date(updatedAt) : new Date();
    const diffMs = Math.max(0, end.getTime() - start.getTime());
    return Math.floor(diffMs / (1000 * 60 * 60 * 24));
  }

  function getSlaStatus(fechaLimite, estado) {
    if (!fechaLimite || isClosedState(estado)) {
      return { code: 'ok', label: 'En tiempo', isUrgent: false };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const parts = String(fechaLimite).slice(0, 10).split('-');
    if (parts.length !== 3) return { code: 'ok', label: 'En tiempo', isUrgent: false };
    const limitDate = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const diffDays = Math.round((limitDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return { code: 'overdue', label: `Atrasado (${Math.abs(diffDays)}d)`, isUrgent: true };
    }
    if (diffDays === 0) {
      return { code: 'today', label: 'Vence hoy', isUrgent: true };
    }
    if (diffDays <= 2) {
      return { code: 'soon', label: `Vence en ${diffDays}d`, isUrgent: false };
    }
    return { code: 'ok', label: 'En tiempo', isUrgent: false };
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const clean = String(dateStr).slice(0, 10);
    const parts = clean.split('-');
    if (parts.length === 3 && !dateStr.includes('T')) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('es-VE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function formatDateTime(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleString('es-VE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function toLocalDatetimeInputValue(isoStr) {
    const d = isoStr ? new Date(isoStr) : new Date();
    if (Number.isNaN(d.getTime())) return '';
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function getPrioridadMeta(prioridad) {
    return PRIORIDADES.find((p) => p.value === prioridad) || PRIORIDADES[2];
  }

  function getEstadoMeta(estado) {
    return ESTADOS.find((e) => e.value === estado) || ESTADOS[0];
  }

  return {
    DEFAULT_LISTS,
    PRIORIDADES,
    ESTADOS,
    CLOSED_STATES,
    buildDemoReclamos,
    escapeHtml,
    isClosedState,
    calcDiasAbiertos,
    getSlaStatus,
    formatDate,
    formatDateTime,
    toLocalDatetimeInputValue,
    getPrioridadMeta,
    getEstadoMeta
  };
})();
