-- ============================================================================
-- DB GESTIÓN (GENIACARE) - ACTUALIZACIÓN DE ESQUEMA SUPABASE
-- Agrega 4 tablas nuevas sin modificar ni borrar la tabla existente `reclamos`
-- ============================================================================

create extension if not exists pgcrypto;

-- Asegura que la función set_updated_at exista
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 1. TABLA: plan_calificacion (Plan Maestro de Calificación y Validación 2027)
-- ----------------------------------------------------------------------------
create table if not exists public.plan_calificacion (
  id uuid primary key default gen_random_uuid(),
  codigo text unique not null,
  elemento text not null,
  categoria text not null, -- Equipos | Áreas | Procesos
  mes_programado text not null,
  etapa_actual text not null default 'Revisión de Protocolo',
  responsables text,
  fecha_recalificacion date,
  estado text not null default 'Pendiente',
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_plan_calificacion_updated_at on public.plan_calificacion;
create trigger trg_plan_calificacion_updated_at
  before update on public.plan_calificacion
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. TABLA: materias_primas_condiciones
-- ----------------------------------------------------------------------------
create table if not exists public.materias_primas_condiciones (
  id uuid primary key default gen_random_uuid(),
  material text unique not null,
  temperatura text,
  humedad text,
  condiciones_especiales text,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_materias_primas_updated_at on public.materias_primas_condiciones;
create trigger trg_materias_primas_updated_at
  before update on public.materias_primas_condiciones
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. TABLA: calibracion_equipos (Metrología)
-- ----------------------------------------------------------------------------
create table if not exists public.calibracion_equipos (
  id uuid primary key default gen_random_uuid(),
  codigo_interno text unique not null,
  nombre_equipo text not null,
  marca_modelo text,
  numero_serie text,
  area_ubicacion text,
  rango_medicion text,
  laboratorio text,
  numero_certificado text,
  fecha_ultima_calibracion date,
  frecuencia_meses integer default 12,
  fecha_proximo_vencimiento date,
  observaciones text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_calibracion_equipos_updated_at on public.calibracion_equipos;
create trigger trg_calibracion_equipos_updated_at
  before update on public.calibracion_equipos
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. TABLA: rondas_verificacion (BPM/BPD)
-- ----------------------------------------------------------------------------
create table if not exists public.rondas_verificacion (
  id uuid primary key default gen_random_uuid(),
  codigo text unique not null,
  fecha date not null default current_date,
  area_verificada text not null,
  formato_revisado text not null,
  resultado text not null default 'Cumple',
  descripcion_hallazgo text,
  accion_correctiva text,
  responsable text,
  estado text not null default 'Abierto',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_rondas_verificacion_updated_at on public.rondas_verificacion;
create trigger trg_rondas_verificacion_updated_at
  before update on public.rondas_verificacion
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. SEGURIDAD RLS (Solo usuarios autenticados)
-- ----------------------------------------------------------------------------
alter table public.plan_calificacion enable row level security;
alter table public.materias_primas_condiciones enable row level security;
alter table public.calibracion_equipos enable row level security;
alter table public.rondas_verificacion enable row level security;

-- Políticas plan_calificacion
drop policy if exists "plan_calificacion_auth_select" on public.plan_calificacion;
create policy "plan_calificacion_auth_select" on public.plan_calificacion for select to authenticated using (auth.role() = 'authenticated');
drop policy if exists "plan_calificacion_auth_insert" on public.plan_calificacion;
create policy "plan_calificacion_auth_insert" on public.plan_calificacion for insert to authenticated with check (auth.role() = 'authenticated');
drop policy if exists "plan_calificacion_auth_update" on public.plan_calificacion;
create policy "plan_calificacion_auth_update" on public.plan_calificacion for update to authenticated using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists "plan_calificacion_auth_delete" on public.plan_calificacion;
create policy "plan_calificacion_auth_delete" on public.plan_calificacion for delete to authenticated using (auth.role() = 'authenticated');

-- Políticas materias_primas_condiciones
drop policy if exists "mp_condiciones_auth_select" on public.materias_primas_condiciones;
create policy "mp_condiciones_auth_select" on public.materias_primas_condiciones for select to authenticated using (auth.role() = 'authenticated');
drop policy if exists "mp_condiciones_auth_insert" on public.materias_primas_condiciones;
create policy "mp_condiciones_auth_insert" on public.materias_primas_condiciones for insert to authenticated with check (auth.role() = 'authenticated');
drop policy if exists "mp_condiciones_auth_update" on public.materias_primas_condiciones;
create policy "mp_condiciones_auth_update" on public.materias_primas_condiciones for update to authenticated using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists "mp_condiciones_auth_delete" on public.materias_primas_condiciones;
create policy "mp_condiciones_auth_delete" on public.materias_primas_condiciones for delete to authenticated using (auth.role() = 'authenticated');

-- Políticas calibracion_equipos
drop policy if exists "calibracion_auth_select" on public.calibracion_equipos;
create policy "calibracion_auth_select" on public.calibracion_equipos for select to authenticated using (auth.role() = 'authenticated');
drop policy if exists "calibracion_auth_insert" on public.calibracion_equipos;
create policy "calibracion_auth_insert" on public.calibracion_equipos for insert to authenticated with check (auth.role() = 'authenticated');
drop policy if exists "calibracion_auth_update" on public.calibracion_equipos;
create policy "calibracion_auth_update" on public.calibracion_equipos for update to authenticated using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists "calibracion_auth_delete" on public.calibracion_equipos;
create policy "calibracion_auth_delete" on public.calibracion_equipos for delete to authenticated using (auth.role() = 'authenticated');

-- Políticas rondas_verificacion
drop policy if exists "rondas_auth_select" on public.rondas_verificacion;
create policy "rondas_auth_select" on public.rondas_verificacion for select to authenticated using (auth.role() = 'authenticated');
drop policy if exists "rondas_auth_insert" on public.rondas_verificacion;
create policy "rondas_auth_insert" on public.rondas_verificacion for insert to authenticated with check (auth.role() = 'authenticated');
drop policy if exists "rondas_auth_update" on public.rondas_verificacion;
create policy "rondas_auth_update" on public.rondas_verificacion for update to authenticated using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');
drop policy if exists "rondas_auth_delete" on public.rondas_verificacion;
create policy "rondas_auth_delete" on public.rondas_verificacion for delete to authenticated using (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 6. DATOS INICIALES (Checklist Comité, Plan 2027 y 20 Materias Primas)
-- ----------------------------------------------------------------------------
insert into public.configuracion_listas (clave, valores) values
  ('comite_gobernanza', '[
    {"id": "gob-1", "texto": "Verificar creación del Comité de Calificación y Validación", "completado": false},
    {"id": "gob-2", "texto": "Revisar procedimiento de calificación", "completado": false},
    {"id": "gob-3", "texto": "Adaptar nomenclatura de protocolos de cavas y almacenes", "completado": false}
  ]'::jsonb)
on conflict (clave) do nothing;

insert into public.plan_calificacion (codigo, elemento, categoria, mes_programado, etapa_actual, responsables, fecha_recalificacion, estado, observaciones) values
  ('CAL-2027-EQ-001', 'Calificación de Cavas Térmicas (2 °C a 8 °C) para transporte no refrigerado', 'Equipos', 'Febrero', 'Revisión de Protocolo', 'Dirección de Operaciones, Calidad, Almacén', '2028-02-28', 'En Progreso', 'Validación térmica de estabilidad con geles refrigerantes en rutas nacionales.'),
  ('CAL-2027-AR-001', 'Calificación de Almacenes de Materias Primas', 'Áreas', 'Marzo', 'Adaptación de Formato', 'Calidad, Almacén, Farmacéutico Regente', '2028-03-31', 'Programado', 'Mapeo térmico y de humedad relativa según condiciones críticas de materias primas.')
on conflict (codigo) do nothing;

insert into public.materias_primas_condiciones (material, temperatura, humedad, condiciones_especiales, observaciones) values
  ('Methocel', '< 32 °C (90 °F)', 'Ambiente seco', 'Control de polvos', 'Mantener en área seca y libre de humedad.'),
  ('Gasa plana', '< 177 °C', 'Condiciones normales', 'Almacenaje estándar limpio', 'Proteger de contaminación física.'),
  ('Gasa leno', 'Evitar extremos frío/calor', 'Ventilado', 'Área ventilada', 'Evitar cambios bruscos de temperatura.'),
  ('Yeso', 'Fresco', 'Seco / evitar humedad', 'Bien ventilado; evitar humedad/agua', 'Crítico: contacto con agua o alta humedad inicia fraguado.'),
  ('Vinnapas', 'Máx. 20 °C', 'Seco', 'Almacenaje y transporte máx. 20 °C', 'Control estricto térmico en almacén y despacho.'),
  ('Pluronic', '25 °C – 149 °C (fresco)', 'Seco', 'Bien cerrado, fresco', 'Mantener envases herméticamente cerrados.'),
  ('Dodigen', '5 °C – 35 °C', 'Seco', 'Fresco, abrigo de luz, seco', 'Proteger de luz directa y temperaturas extremas.'),
  ('Alcohol desnaturalizado', '15 °C – 25 °C (máx. 25–30 °C)', 'Controlada', 'Hermético', 'Área ventilada para inflamables; envase hermético.'),
  ('Cloruro de metileno', '15 °C – 25 °C (rango 5–30 °C)', 'Controlada', 'Ventilado', 'Mantener en zona con extracción/ventilación adecuada.'),
  ('Poliestireno', '15 °C – 25 °C (máx. 30 °C)', 'Seco', 'Fresco y seco', 'Evitar fuentes de calor directo.'),
  ('Acelerante Sulfato (GAP)', 'Ambiente fresco', 'Evitar humedad', 'Empaque original', 'Conservar sellado en su empaque original.'),
  ('Estuches (cajas plegadizas)', '18 °C – 24 °C (máx. 25 °C)', 'HR 40 % – 55 %', 'Estiba protegida de deformación', 'Control de humedad para evitar ablandamiento del cartón.'),
  ('Mentol', '< 25 °C (ideal 15 °C – 25 °C)', 'Seco', 'Seco y frío, sin luz directa', 'Volátil: mantener cerrado y alejado de la luz.'),
  ('Vaselina', 'Fresco / ambiente', 'Protegida de humedad', 'Protegida de calor, humedad, polvo y luz', 'Mantener recipientes bien tapados.'),
  ('Cera', '15 °C – 25 °C (máx. 27 °C)', 'Seco', 'Seco y ventilado', 'Evitar reblandecimiento por exceso de calor.'),
  ('Velos', '15 °C – 25 °C (límite 5–30 °C)', 'HR < 60 %', 'Almacenaje limpio sobre paletas', 'Controlar HR < 60 % para preservar integridad.'),
  ('Manga impresa/transparente', '15 °C – 25 °C', 'HR 40 % – 65 %', 'Protegida de polvo y luz solar', 'Evitar adherencia entre capas por calor.'),
  ('Películas transparente/impresa', '13 °C – 35 °C', 'Controlada', 'Almacenaje horizontal/vertical según bobina', 'Proteger de polvo y aplastamiento.'),
  ('Etiquetas (10x10, 4x2)', '15 °C – 25 °C (ideal 20–23 °C)', 'HR 40 % – 60 %', 'Preservar adhesivo en rango ideal', 'Humedad o calor excesivo afecta el adhesivo.'),
  ('Bultos (Shipbox)', '15 °C – 25 °C (rango 5–30 °C)', 'HR 30 % – 60 % (máx. 70 %)', 'Sobre paletas, sin contacto directo con piso', 'Evitar humedad > 70 % para mantener resistencia estructural.')
on conflict (material) do nothing;
