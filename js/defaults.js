/**
 * Valores por defecto, constantes de flujo y utilidades de fecha/formato.
 * Incluye Reclamos + Plan de Calificación 2027 + Calibración + Rondas BPM/BPD.
 */
window.GENIACARE_DEFAULTS = (function () {
  const COMITE_GOBERNANZA_DEFAULT = [
    { id: 'gob-1', texto: 'Verificar creación del Comité de Calificación y Validación', completado: false },
    { id: 'gob-2', texto: 'Revisar procedimiento de calificación', completado: false },
    { id: 'gob-3', texto: 'Adaptar nomenclatura de protocolos de cavas y almacenes', completado: false }
  ];

  const CONTROL_DOCUMENTAL_DEFAULT = {
    ficha_reclamo: {
      titulo: 'Reporte Oficial de Reclamo',
      codigo: 'FOR-GC-REC-01',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    },
    matriz_reclamos: {
      titulo: 'Matriz de Gestión de Reclamos',
      codigo: 'FOR-GC-REC-02',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    },
    plan_calificacion: {
      titulo: 'Plan Maestro de Calificación 2027',
      codigo: 'FOR-GC-CAL-01',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    },
    materias_primas: {
      titulo: 'Condiciones de Materias Primas',
      codigo: 'FOR-GC-CAL-02',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    },
    calibracion: {
      titulo: 'Inventario y Calibración de Equipos',
      codigo: 'FOR-GC-MET-01',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    },
    rondas_bpm: {
      titulo: 'Rondas de Verificación BPM/BPD',
      codigo: 'FOR-GC-BPM-01',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    },
    audit_trail: {
      titulo: 'Registro de Pista de Auditoría ALCOA+',
      codigo: 'FOR-GC-AUD-01',
      revision: 'Rev. 01',
      vigencia: '2026-01'
    }
  };

  const ROLES_DEFINICION = {
    admin_calidad: {
      label: 'Calidad / Admin',
      badgeClass: 'bg-[#F4F0FA] text-[#5B2C91] border border-[#5B2C91]/30',
      description: 'Acceso total: crear, editar, aprobar, reabrir, anular y configurar sistema.'
    },
    regente_aprobador: {
      label: 'Regente / Aprobador',
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      description: 'Crear, editar, aprobar, cerrar y reabrir registros cerrados con justificación.'
    },
    analista_operador: {
      label: 'Analista / Operador',
      badgeClass: 'bg-sky-50 text-sky-700 border border-sky-200',
      description: 'Crear y editar registros abiertos; no puede reabrir cerrados ni anular.'
    },
    auditor_lectura: {
      label: 'Auditor / Solo Lectura',
      badgeClass: 'bg-slate-100 text-slate-700 border border-slate-300',
      description: 'Solo lectura, consulta de pista de auditoría, exportación CSV e impresión PDF.'
    }
  };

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
      logoUrl: '',
      companyName: ''
    },
    comite_gobernanza: COMITE_GOBERNANZA_DEFAULT,
    control_documental: CONTROL_DOCUMENTAL_DEFAULT
  };

  const PRIORIDADES = [
    { value: 'Crítica', badgeClass: 'badge-prioridad-critica', weight: 4 },
    { value: 'Alta', badgeClass: 'badge-prioridad-alta', weight: 3 },
    { value: 'Media', badgeClass: 'badge-prioridad-media', weight: 2 },
    { value: 'Baja', badgeClass: 'badge-prioridad-baja', weight: 1 }
  ];

  const ESTADOS = [
    { value: 'Nuevo', badgeClass: 'badge-estado-nuevo', colorDot: '#5B2C91' },
    { value: 'En Revisión', badgeClass: 'badge-estado-revision', colorDot: '#8E54E9' },
    { value: 'Esperando Planta/Calidad', badgeClass: 'badge-estado-planta', colorDot: '#d97706' },
    { value: 'Esperando Cliente', badgeClass: 'badge-estado-cliente', colorDot: '#0891b2' },
    { value: 'Resolución Aprobada', badgeClass: 'badge-estado-aprobada', colorDot: '#0d9488' },
    { value: 'Cerrado', badgeClass: 'badge-estado-cerrado', colorDot: '#16a34a' },
    { value: 'Rechazado', badgeClass: 'badge-estado-rechazado', colorDot: '#64748b' }
  ];

  const CLOSED_STATES = ['Cerrado', 'Rechazado'];

  // Constantes Plan de Calificación 2027
  const MESES_2027 = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
  ];
  const CATEGORIAS_CALIFICACION = ['Equipos', 'Áreas', 'Procesos'];
  const ETAPAS_CALIFICACION = [
    'Revisión de Protocolo',
    'Adaptación de Formato',
    'DQ',
    'IQ',
    'OQ',
    'PQ',
    'Aprobado'
  ];
  const ESTADOS_CALIFICACION = ['Programado', 'En Progreso', 'Completado', 'Pendiente', 'Reprogramado'];

  // Constantes Rondas BPM/BPD
  const AREAS_RONDAS = [
    'Almacén Materias Primas',
    'Despacho / Cavas',
    'Producción Yeso',
    'Producción Guata',
    'Producción Mentol',
    'Control de Calidad',
    'Empaque y Etiquetado'
  ];
  const RESULTADOS_RONDAS = ['Cumple', 'Cumple con observaciones', 'No cumple'];
  const ESTADOS_RONDAS = ['Abierto', 'En seguimiento', 'Cerrado'];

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
        fecha_limite: daysOffsetDateOnly(-1),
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
        fecha_limite: daysOffsetDateOnly(0),
        cliente_nombre: 'Droguería Central Los Andes',
        cliente_contacto: '0212-5558831 / reclamos@drogueriacentral.com',
        canal_ingreso: 'Correo',
        producto: 'Venda de Yeso',
        numero_lote: 'GY-2026-0412',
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

  function buildDemoPlanCalificacion() {
    return [
      {
        id: 'cal-1',
        codigo: 'CAL-2027-EQ-001',
        elemento: 'Calificación de Cavas Térmicas (2 °C a 8 °C) para transporte no refrigerado',
        categoria: 'Equipos',
        mes_programado: 'Febrero',
        etapa_actual: 'Revisión de Protocolo',
        responsables: 'Dirección de Operaciones, Calidad, Almacén',
        fecha_recalificacion: '2028-02-28',
        estado: 'En Progreso',
        observaciones: 'Validación térmica de estabilidad con geles refrigerantes en rutas nacionales.'
      },
      {
        id: 'cal-2',
        codigo: 'CAL-2027-AR-001',
        elemento: 'Calificación de Almacenes de Materias Primas',
        categoria: 'Áreas',
        mes_programado: 'Marzo',
        etapa_actual: 'Adaptación de Formato',
        responsables: 'Calidad, Almacén, Farmacéutico Regente',
        fecha_recalificacion: '2028-03-31',
        estado: 'Programado',
        observaciones: 'Mapeo térmico y de humedad relativa según condiciones críticas de materias primas.'
      },
      {
        id: 'cal-3',
        codigo: 'CAL-2027-PR-001',
        elemento: 'Validación de Proceso de Acondicionamiento de Geles Refrigerantes',
        categoria: 'Procesos',
        mes_programado: 'Abril',
        etapa_actual: 'DQ',
        responsables: 'Calidad, Dirección de Operaciones',
        fecha_recalificacion: '2028-04-30',
        estado: 'Programado',
        observaciones: 'Verificación de tiempos de congelación y estabilización previa al despacho.'
      }
    ];
  }

  const DEFAULT_MATERIAS_PRIMAS = [
    { id: 'mp-1', material: 'Methocel', temperatura: '< 32 °C (90 °F)', humedad: 'Ambiente seco', condiciones_especiales: 'Control de polvos', observaciones: 'Mantener en área seca y libre de humedad.' },
    { id: 'mp-2', material: 'Gasa plana', temperatura: '< 177 °C', humedad: 'Condiciones normales', condiciones_especiales: 'Almacenaje estándar limpio', observaciones: 'Proteger de contaminación física.' },
    { id: 'mp-3', material: 'Gasa leno', temperatura: 'Evitar extremos frío/calor', humedad: 'Ventilado', condiciones_especiales: 'Área ventilada', observaciones: 'Evitar cambios bruscos de temperatura.' },
    { id: 'mp-4', material: 'Yeso', temperatura: 'Fresco', humedad: 'Seco / evitar humedad', condiciones_especiales: 'Bien ventilado; evitar humedad/agua', observaciones: 'Crítico: contacto con agua o alta humedad inicia fraguado.' },
    { id: 'mp-5', material: 'Vinnapas', temperatura: 'Máx. 20 °C', humedad: 'Seco', condiciones_especiales: 'Almacenaje y transporte máx. 20 °C', observaciones: 'Control estricto térmico en almacén y despacho.' },
    { id: 'mp-6', material: 'Pluronic', temperatura: '25 °C – 149 °C (fresco)', humedad: 'Seco', condiciones_especiales: 'Bien cerrado, fresco', observaciones: 'Mantener envases herméticamente cerrados.' },
    { id: 'mp-7', material: 'Dodigen', temperatura: '5 °C – 35 °C', humedad: 'Seco', condiciones_especiales: 'Fresco, abrigo de luz, seco', observaciones: 'Proteger de luz directa y temperaturas extremas.' },
    { id: 'mp-8', material: 'Alcohol desnaturalizado', temperatura: '15 °C – 25 °C (máx. 25–30 °C)', humedad: 'Controlada', condiciones_especiales: 'Hermético', observaciones: 'Área ventilada para inflamables; envase hermético.' },
    { id: 'mp-9', material: 'Cloruro de metileno', temperatura: '15 °C – 25 °C (rango 5–30 °C)', humedad: 'Controlada', condiciones_especiales: 'Ventilado', observaciones: 'Mantener en zona con extracción/ventilación adecuada.' },
    { id: 'mp-10', material: 'Poliestireno', temperatura: '15 °C – 25 °C (máx. 30 °C)', humedad: 'Seco', condiciones_especiales: 'Fresco y seco', observaciones: 'Evitar fuentes de calor directo.' },
    { id: 'mp-11', material: 'Acelerante Sulfato (GAP)', temperatura: 'Ambiente fresco', humedad: 'Evitar humedad', condiciones_especiales: 'Empaque original', observaciones: 'Conservar sellado en su empaque original.' },
    { id: 'mp-12', material: 'Estuches (cajas plegadizas)', temperatura: '18 °C – 24 °C (máx. 25 °C)', humedad: 'HR 40 % – 55 %', condiciones_especiales: 'Estiba protegida de deformación', observaciones: 'Control de humedad para evitar ablandamiento del cartón.' },
    { id: 'mp-13', material: 'Mentol', temperatura: '< 25 °C (ideal 15 °C – 25 °C)', humedad: 'Seco', condiciones_especiales: 'Seco y frío, sin luz directa', observaciones: 'Volátil: mantener cerrado y alejado de la luz.' },
    { id: 'mp-14', material: 'Vaselina', temperatura: 'Fresco / ambiente', humedad: 'Protegida de humedad', condiciones_especiales: 'Protegida de calor, humedad, polvo y luz', observaciones: 'Mantener recipientes bien tapados.' },
    { id: 'mp-15', material: 'Cera', temperatura: '15 °C – 25 °C (máx. 27 °C)', humedad: 'Seco', condiciones_especiales: 'Seco y ventilado', observaciones: 'Evitar reblandecimiento por exceso de calor.' },
    { id: 'mp-16', material: 'Velos', temperatura: '15 °C – 25 °C (límite 5–30 °C)', humedad: 'HR < 60 %', condiciones_especiales: 'Almacenaje limpio sobre paletas', observaciones: 'Controlar HR < 60 % para preservar integridad.' },
    { id: 'mp-17', material: 'Manga impresa/transparente', temperatura: '15 °C – 25 °C', humedad: 'HR 40 % – 65 %', condiciones_especiales: 'Protegida de polvo y luz solar', observaciones: 'Evitar adherencia entre capas por calor.' },
    { id: 'mp-18', material: 'Películas transparente/impresa', temperatura: '13 °C – 35 °C', humedad: 'Controlada', condiciones_especiales: 'Almacenaje horizontal/vertical según bobina', observaciones: 'Proteger de polvo y aplastamiento.' },
    { id: 'mp-19', material: 'Etiquetas (10x10, 4x2)', temperatura: '15 °C – 25 °C (ideal 20–23 °C)', humedad: 'HR 40 % – 60 %', condiciones_especiales: 'Preservar adhesivo en rango ideal', observaciones: 'Humedad o calor excesivo afecta el adhesivo.' },
    { id: 'mp-20', material: 'Bultos (Shipbox)', temperatura: '15 °C – 25 °C (rango 5–30 °C)', humedad: 'HR 30 % – 60 % (máx. 70 %)', condiciones_especiales: 'Sobre paletas, sin contacto directo con piso', observaciones: 'Evitar humedad > 70 % para mantener resistencia estructural.' }
  ];

  function buildDemoCalibracion() {
    return [
      {
        id: 'eq-1',
        codigo_interno: 'MET-DL-001',
        nombre_equipo: 'Data Logger Temperatura/HR',
        marca_modelo: 'Elitech RC-4HC',
        numero_serie: 'EL-984210',
        area_ubicacion: 'Almacén Materias Primas',
        rango_medicion: '-30 °C a 60 °C / 0–99 % HR',
        laboratorio: 'SENCAMER / Metrología Certificada',
        numero_certificado: 'CERT-2026-0412',
        fecha_ultima_calibracion: daysOffsetDateOnly(-180),
        frecuencia_meses: 12,
        fecha_proximo_vencimiento: daysOffsetDateOnly(185),
        observaciones: 'Ubicado en zona crítica de Mentol y Vinnapas.'
      },
      {
        id: 'eq-2',
        codigo_interno: 'MET-TH-002',
        nombre_equipo: 'Termohigrómetro Digital',
        marca_modelo: 'Testo 608-H1',
        numero_serie: 'TS-441092',
        area_ubicacion: 'Despacho / Cavas',
        rango_medicion: '0 °C a 50 °C / 10–95 % HR',
        laboratorio: 'ISO/IEC 17025 Lab Metrocal',
        numero_certificado: 'MC-2026-119',
        fecha_ultima_calibracion: daysOffsetDateOnly(-350),
        frecuencia_meses: 12,
        fecha_proximo_vencimiento: daysOffsetDateOnly(15), // Por vencer (<30d)
        observaciones: 'Programar retiro para recalibración anual.'
      },
      {
        id: 'eq-3',
        codigo_interno: 'MET-PT-003',
        nombre_equipo: 'Pistola Térmica Infrarroja',
        marca_modelo: 'Fluke 62 Max+',
        numero_serie: 'FL-772134',
        area_ubicacion: 'Despacho / Cavas',
        rango_medicion: '-30 °C a 650 °C',
        laboratorio: 'SENCAMER',
        numero_certificado: 'SEN-2025-882',
        fecha_ultima_calibracion: daysOffsetDateOnly(-380),
        frecuencia_meses: 12,
        fecha_proximo_vencimiento: daysOffsetDateOnly(-15), // Vencido
        observaciones: 'Uso restringido hasta renovar certificado.'
      },
      {
        id: 'eq-4',
        codigo_interno: 'MET-BL-004',
        nombre_equipo: 'Balanza Analítica de Precisión',
        marca_modelo: 'Ohaus Explorer EX224',
        numero_serie: 'OH-552019',
        area_ubicacion: 'Control de Calidad',
        rango_medicion: '0.1 mg a 220 g',
        laboratorio: 'ISO/IEC 17025 Lab Metrocal',
        numero_certificado: 'MC-2026-508',
        fecha_ultima_calibracion: daysOffsetDateOnly(-90),
        frecuencia_meses: 12,
        fecha_proximo_vencimiento: daysOffsetDateOnly(275),
        observaciones: 'Verificación diaria con pesa patrón F1.'
      }
    ];
  }

  function buildDemoRondas() {
    return [
      {
        id: 'ron-1',
        codigo: 'RVR-2027-001',
        fecha: daysOffsetDateOnly(-2),
        area_verificada: 'Almacén Materias Primas',
        formato_revisado: 'Control de temperatura y humedad',
        resultado: 'Cumple',
        descripcion_hallazgo: 'Registros completos mañana y tarde dentro de rango (19.5 °C / 48 % HR).',
        accion_correctiva: 'N/A',
        responsable: 'Damalys Briceño',
        estado: 'Cerrado'
      },
      {
        id: 'ron-2',
        codigo: 'RVR-2027-002',
        fecha: daysOffsetDateOnly(-1),
        area_verificada: 'Despacho / Cavas',
        formato_revisado: 'Acondicionamiento de geles refrigerantes',
        resultado: 'Cumple con observaciones',
        descripcion_hallazgo: 'Faltó registrar la hora exacta de salida en 1 de las 4 planillas revisadas.',
        accion_correctiva: 'Reforzar llenado de hora de despacho con el supervisor de almacén.',
        responsable: 'Coordinador de Almacén',
        estado: 'En seguimiento'
      },
      {
        id: 'ron-3',
        codigo: 'RVR-2027-003',
        fecha: daysOffsetDateOnly(0),
        area_verificada: 'Despacho / Cavas',
        formato_revisado: 'Registro de entrega/factura con foto térmica',
        resultado: 'No cumple',
        descripcion_hallazgo: 'Dos despachos foráneos sin respaldo fotográfico de temperatura en plataforma.',
        accion_correctiva: 'Solicitar foto obligatoria antes de cerrar guía de transporte.',
        responsable: 'Dirección de Operaciones',
        estado: 'Abierto'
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

  function getCalibracionStatus(fechaVencimiento) {
    if (!fechaVencimiento) {
      return { code: 'sin_fecha', label: 'Sin fecha', badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200' };
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const parts = String(fechaVencimiento).slice(0, 10).split('-');
    if (parts.length !== 3) {
      return { code: 'sin_fecha', label: 'Sin fecha', badgeClass: 'bg-slate-100 text-slate-600 border border-slate-200' };
    }
    const due = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return {
        code: 'vencido',
        label: `Vencido (${Math.abs(diffDays)}d)`,
        badgeClass: 'bg-red-50 text-red-700 border border-red-200'
      };
    }
    if (diffDays <= 30) {
      return {
        code: 'por_vencer',
        label: diffDays === 0 ? 'Vence hoy' : `Por vencer (${diffDays}d)`,
        badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200'
      };
    }
    return {
      code: 'vigente',
      label: 'Vigente',
      badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-200'
    };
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
    COMITE_GOBERNANZA_DEFAULT,
    CONTROL_DOCUMENTAL_DEFAULT,
    ROLES_DEFINICION,
    DEFAULT_LISTS,
    PRIORIDADES,
    ESTADOS,
    CLOSED_STATES,
    MESES_2027,
    CATEGORIAS_CALIFICACION,
    ETAPAS_CALIFICACION,
    ESTADOS_CALIFICACION,
    AREAS_RONDAS,
    RESULTADOS_RONDAS,
    ESTADOS_RONDAS,
    DEFAULT_MATERIAS_PRIMAS,
    buildDemoReclamos,
    buildDemoPlanCalificacion,
    buildDemoCalibracion,
    buildDemoRondas,
    escapeHtml,
    isClosedState,
    calcDiasAbiertos,
    getSlaStatus,
    getCalibracionStatus,
    formatDate,
    formatDateTime,
    toLocalDatetimeInputValue,
    getPrioridadMeta,
    getEstadoMeta
  };
})();
