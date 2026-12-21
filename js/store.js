/**
 * Capa de datos unificada: Supabase (online) o localStorage (Modo Demo automático).
 * Soporta los 4 módulos: reclamos, plan_calificacion, materias_primas_condiciones,
 * calibracion_equipos y rondas_verificacion.
 */
window.GENIACARE_STORE = (function () {
  const LS_KEYS = {
    RECLAMOS: 'geniacare_demo_reclamos_v1',
    CONFIG: 'geniacare_demo_config_v1',
    SESSION: 'geniacare_demo_session_v1',
    plan_calificacion: 'db_gestion_demo_plan_cal_v1',
    materias_primas_condiciones: 'db_gestion_demo_mp_cond_v1',
    calibracion_equipos: 'db_gestion_demo_calibracion_v1',
    rondas_verificacion: 'db_gestion_demo_rondas_v1'
  };

  let supabaseClient = null;
  let demoMode = true;

  function init() {
    const cfg = window.GENIACARE_CONFIG || {};
    const url = (cfg.SUPABASE_URL || '').trim();
    const key = (cfg.SUPABASE_ANON_KEY || '').trim();
    const hasCreds =
      url.length > 10 &&
      key.length > 20 &&
      !url.includes('tu-proyecto') &&
      !key.includes('tu-clave');

    if (hasCreds && window.supabase && typeof window.supabase.createClient === 'function') {
      supabaseClient = window.supabase.createClient(url, key);
      demoMode = false;
    } else {
      supabaseClient = null;
      demoMode = true;
      seedDemoIfNeeded();
    }
  }

  function seedDemoIfNeeded() {
    const D = window.GENIACARE_DEFAULTS;
    if (!localStorage.getItem(LS_KEYS.RECLAMOS)) {
      localStorage.setItem(LS_KEYS.RECLAMOS, JSON.stringify(D.buildDemoReclamos()));
    }
    if (!localStorage.getItem(LS_KEYS.CONFIG)) {
      localStorage.setItem(LS_KEYS.CONFIG, JSON.stringify(D.DEFAULT_LISTS));
    }
    if (!localStorage.getItem(LS_KEYS.plan_calificacion)) {
      localStorage.setItem(LS_KEYS.plan_calificacion, JSON.stringify(D.buildDemoPlanCalificacion()));
    }
    if (!localStorage.getItem(LS_KEYS.materias_primas_condiciones)) {
      localStorage.setItem(LS_KEYS.materias_primas_condiciones, JSON.stringify(D.DEFAULT_MATERIAS_PRIMAS));
    }
    if (!localStorage.getItem(LS_KEYS.calibracion_equipos)) {
      localStorage.setItem(LS_KEYS.calibracion_equipos, JSON.stringify(D.buildDemoCalibracion()));
    }
    if (!localStorage.getItem(LS_KEYS.rondas_verificacion)) {
      localStorage.setItem(LS_KEYS.rondas_verificacion, JSON.stringify(D.buildDemoRondas()));
    }
  }

  function isDemoMode() {
    return demoMode;
  }

  function getDisplayNameFromSession(session) {
    const defaultName = (window.GENIACARE_CONFIG && window.GENIACARE_CONFIG.DEFAULT_RESPONSABLE) || 'Damalys Briceño';
    if (!session || !session.user) return defaultName;
    const meta = session.user.user_metadata || {};
    return meta.full_name || meta.nombre || defaultName;
  }

  async function getSession() {
    if (demoMode) {
      const raw = localStorage.getItem(LS_KEYS.SESSION);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (_) {
        return null;
      }
    }
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  async function signIn(email, password) {
    if (demoMode) {
      return signInDemo(email);
    }
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) throw error;
    return data.session;
  }

  async function signInDemo(email) {
    const session = {
      user: {
        id: 'demo-user-damalys',
        email: email || 'damalys.briceno@geniacare.com',
        user_metadata: {
          full_name:
            (window.GENIACARE_CONFIG && window.GENIACARE_CONFIG.DEFAULT_RESPONSABLE) ||
            'Damalys Briceño'
        }
      },
      mode: 'demo'
    };
    localStorage.setItem(LS_KEYS.SESSION, JSON.stringify(session));
    return session;
  }

  async function signOut() {
    if (demoMode) {
      localStorage.removeItem(LS_KEYS.SESSION);
      return;
    }
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
  }

  function generateNextCaseId(existingReclamos) {
    const year = new Date().getFullYear();
    const prefix = `GC-${year}-`;
    let maxSeq = 0;
    (existingReclamos || []).forEach((item) => {
      if (typeof item.id_caso === 'string' && item.id_caso.startsWith(prefix)) {
        const num = parseInt(item.id_caso.slice(prefix.length), 10);
        if (!Number.isNaN(num) && num > maxSeq) maxSeq = num;
      }
    });
    return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
  }

  async function fetchReclamos() {
    if (demoMode) {
      seedDemoIfNeeded();
      const raw = localStorage.getItem(LS_KEYS.RECLAMOS);
      const list = raw ? JSON.parse(raw) : [];
      return list.sort((a, b) => new Date(b.fecha_ingreso) - new Date(a.fecha_ingreso));
    }
    const { data, error } = await supabaseClient
      .from('reclamos')
      .select('*')
      .order('fecha_ingreso', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function createReclamo(payload) {
    const cleanPayload = { ...payload };
    if (demoMode) {
      const list = await fetchReclamos();
      const now = new Date().toISOString();
      const nuevo = {
        ...cleanPayload,
        id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        id_caso: cleanPayload.id_caso && cleanPayload.id_caso.trim()
          ? cleanPayload.id_caso.trim()
          : generateNextCaseId(list),
        fecha_ingreso: cleanPayload.fecha_ingreso || now,
        created_at: now,
        updated_at: now
      };
      list.unshift(nuevo);
      localStorage.setItem(LS_KEYS.RECLAMOS, JSON.stringify(list));
      return nuevo;
    }

    const session = await getSession();
    const insertData = {
      ...cleanPayload,
      id_caso: cleanPayload.id_caso && cleanPayload.id_caso.trim() ? cleanPayload.id_caso.trim() : null,
      created_by: session && session.user ? session.user.id : null
    };
    const { data, error } = await supabaseClient
      .from('reclamos')
      .insert([insertData])
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function updateReclamo(id, payload) {
    const cleanPayload = { ...payload };
    if (demoMode) {
      const list = await fetchReclamos();
      const idx = list.findIndex((r) => r.id === id);
      if (idx === -1) throw new Error('Reclamo no encontrado.');
      list[idx] = {
        ...list[idx],
        ...cleanPayload,
        updated_at: new Date().toISOString()
      };
      localStorage.setItem(LS_KEYS.RECLAMOS, JSON.stringify(list));
      return list[idx];
    }

    const { data, error } = await supabaseClient
      .from('reclamos')
      .update(cleanPayload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteReclamo(id) {
    if (demoMode) {
      const list = await fetchReclamos();
      const filtered = list.filter((r) => r.id !== id);
      localStorage.setItem(LS_KEYS.RECLAMOS, JSON.stringify(filtered));
      return true;
    }
    const { error } = await supabaseClient.from('reclamos').delete().eq('id', id);
    if (error) throw error;
    return true;
  }

  // CRUD genérico para los 3 nuevos módulos
  async function fetchTable(tableName, orderCol, ascending) {
    if (demoMode) {
      seedDemoIfNeeded();
      const lsKey = LS_KEYS[tableName];
      const raw = lsKey ? localStorage.getItem(lsKey) : '[]';
      return raw ? JSON.parse(raw) : [];
    }
    let query = supabaseClient.from(tableName).select('*');
    if (orderCol) {
      query = query.order(orderCol, { ascending: Boolean(ascending) });
    }
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async function createRow(tableName, payload) {
    if (demoMode) {
      const list = await fetchTable(tableName);
      const now = new Date().toISOString();
      const nuevo = {
        ...payload,
        id: `demo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        created_at: now,
        updated_at: now
      };
      list.unshift(nuevo);
      localStorage.setItem(LS_KEYS[tableName], JSON.stringify(list));
      return nuevo;
    }
    const { data, error } = await supabaseClient
      .from(tableName)
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function updateRow(tableName, id, payload) {
    if (demoMode) {
      const list = await fetchTable(tableName);
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) throw new Error('Registro no encontrado.');
      list[idx] = { ...list[idx], ...payload, updated_at: new Date().toISOString() };
      localStorage.setItem(LS_KEYS[tableName], JSON.stringify(list));
      return list[idx];
    }
    const { data, error } = await supabaseClient
      .from(tableName)
      .update(payload)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  async function deleteRow(tableName, id) {
    if (demoMode) {
      const list = await fetchTable(tableName);
      const filtered = list.filter((item) => item.id !== id);
      localStorage.setItem(LS_KEYS[tableName], JSON.stringify(filtered));
      return true;
    }
    const { error } = await supabaseClient.from(tableName).delete().eq('id', id);
    if (error) throw error;
    return true;
  }

  async function fetchConfig() {
    const defaults = JSON.parse(JSON.stringify(window.GENIACARE_DEFAULTS.DEFAULT_LISTS));
    if (demoMode) {
      seedDemoIfNeeded();
      try {
        const saved = JSON.parse(localStorage.getItem(LS_KEYS.CONFIG) || '{}');
        return {
          ...defaults,
          ...saved,
          branding: { ...defaults.branding, ...(saved.branding || {}) }
        };
      } catch (_) {
        return defaults;
      }
    }

    const { data, error } = await supabaseClient
      .from('configuracion_listas')
      .select('clave, valores');
    if (error) throw error;

    const merged = { ...defaults };
    (data || []).forEach((row) => {
      merged[row.clave] = row.valores;
    });
    return merged;
  }

  async function saveConfig(configObj) {
    if (demoMode) {
      localStorage.setItem(LS_KEYS.CONFIG, JSON.stringify(configObj));
      return configObj;
    }
    const rows = Object.keys(configObj).map((clave) => ({
      clave,
      valores: configObj[clave]
    }));
    const { error } = await supabaseClient
      .from('configuracion_listas')
      .upsert(rows, { onConflict: 'clave' });
    if (error) throw error;
    return configObj;
  }

  async function saveConfigKey(clave, valores) {
    if (demoMode) {
      const cfg = await fetchConfig();
      cfg[clave] = valores;
      localStorage.setItem(LS_KEYS.CONFIG, JSON.stringify(cfg));
      return valores;
    }
    const { error } = await supabaseClient
      .from('configuracion_listas')
      .upsert([{ clave, valores }], { onConflict: 'clave' });
    if (error) throw error;
    return valores;
  }

  async function resetDemoData() {
    if (!demoMode) return;
    const D = window.GENIACARE_DEFAULTS;
    localStorage.setItem(LS_KEYS.RECLAMOS, JSON.stringify(D.buildDemoReclamos()));
    localStorage.setItem(LS_KEYS.CONFIG, JSON.stringify(D.DEFAULT_LISTS));
    localStorage.setItem(LS_KEYS.plan_calificacion, JSON.stringify(D.buildDemoPlanCalificacion()));
    localStorage.setItem(LS_KEYS.materias_primas_condiciones, JSON.stringify(D.DEFAULT_MATERIAS_PRIMAS));
    localStorage.setItem(LS_KEYS.calibracion_equipos, JSON.stringify(D.buildDemoCalibracion()));
    localStorage.setItem(LS_KEYS.rondas_verificacion, JSON.stringify(D.buildDemoRondas()));
  }

  init();

  return {
    isDemoMode,
    getDisplayNameFromSession,
    getSession,
    signIn,
    signInDemo,
    signOut,
    generateNextCaseId,
    fetchReclamos,
    createReclamo,
    updateReclamo,
    deleteReclamo,
    fetchTable,
    createRow,
    updateRow,
    deleteRow,
    fetchConfig,
    saveConfig,
    saveConfigKey,
    resetDemoData
  };
})();
