-- ============================================================================
-- DB GESTIÓN (GENIACARE) - MIGRACIÓN ISO 9001:2015 + BPM / ALCOA+
-- 100% idempotente: no borra datos ni tablas existentes.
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
-- 1. COLUMNAS ISO/BPM EN TABLA: reclamos
-- ----------------------------------------------------------------------------
alter table public.reclamos
  add column if not exists evidencias jsonb not null default '[]'::jsonb,
  add column if not exists anulado boolean not null default false,
  add column if not exists motivo_anulacion text,
  add column if not exists anulado_por text,
  add column if not exists anulado_en timestamptz,
  add column if not exists causa_raiz text,
  add column if not exists accion_preventiva text,
  add column if not exists capa_responsable text,
  add column if not exists capa_fecha_compromiso date,
  add column if not exists eficacia_verificada boolean not null default false,
  add column if not exists eficacia_notas text,
  add column if not exists eficacia_fecha date;

-- ----------------------------------------------------------------------------
-- 2. COLUMNAS ISO/BPM EN TABLA: rondas_verificacion
-- ----------------------------------------------------------------------------
alter table public.rondas_verificacion
  add column if not exists evidencias jsonb not null default '[]'::jsonb,
  add column if not exists anulado boolean not null default false,
  add column if not exists motivo_anulacion text,
  add column if not exists anulado_por text,
  add column if not exists anulado_en timestamptz,
  add column if not exists causa_raiz text,
  add column if not exists capa_responsable text,
  add column if not exists capa_fecha_compromiso date,
  add column if not exists eficacia_verificada boolean not null default false,
  add column if not exists eficacia_notas text,
  add column if not exists eficacia_fecha date;

-- ----------------------------------------------------------------------------
-- 3. COLUMNAS ISO/BPM EN TABLAS: plan_calificacion y calibracion_equipos
-- ----------------------------------------------------------------------------
alter table public.plan_calificacion
  add column if not exists evidencias jsonb not null default '[]'::jsonb,
  add column if not exists anulado boolean not null default false,
  add column if not exists motivo_anulacion text,
  add column if not exists anulado_por text,
  add column if not exists anulado_en timestamptz;

alter table public.calibracion_equipos
  add column if not exists evidencias jsonb not null default '[]'::jsonb,
  add column if not exists anulado boolean not null default false,
  add column if not exists motivo_anulacion text,
  add column if not exists anulado_por text,
  add column if not exists anulado_en timestamptz;

-- ----------------------------------------------------------------------------
-- 4. TABLA: perfiles_usuarios (Segregación de Roles BPM)
-- ----------------------------------------------------------------------------
create table if not exists public.perfiles_usuarios (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  nombre_completo text not null,
  rol text not null default 'analista_operador'
    check (rol in ('admin_calidad', 'regente_aprobador', 'analista_operador', 'auditor_lectura')),
  activo boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_perfiles_usuarios_updated_at on public.perfiles_usuarios;
create trigger trg_perfiles_usuarios_updated_at
  before update on public.perfiles_usuarios
  for each row execute function public.set_updated_at();

alter table public.perfiles_usuarios enable row level security;

drop policy if exists "perfiles_auth_select" on public.perfiles_usuarios;
create policy "perfiles_auth_select" on public.perfiles_usuarios
  for select to authenticated using (auth.role() = 'authenticated');

drop policy if exists "perfiles_auth_insert" on public.perfiles_usuarios;
create policy "perfiles_auth_insert" on public.perfiles_usuarios
  for insert to authenticated with check (auth.role() = 'authenticated');

drop policy if exists "perfiles_auth_update" on public.perfiles_usuarios;
create policy "perfiles_auth_update" on public.perfiles_usuarios
  for update to authenticated using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Semilla automática para Damalys Briceño como admin_calidad
insert into public.perfiles_usuarios (id, email, nombre_completo, rol, activo)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'nombre', 'Damalys Briceño'),
  'admin_calidad',
  true
from auth.users u
where lower(u.email) = lower('Damabrilu@gmail.com')
on conflict (email) do update
  set rol = 'admin_calidad',
      activo = true;

-- ----------------------------------------------------------------------------
-- 5. TABLA INMUTABLE: audit_trail (Pista de Auditoría ALCOA+)
-- Solo SELECT e INSERT permitidos (sin UPDATE ni DELETE).
-- ----------------------------------------------------------------------------
create table if not exists public.audit_trail (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  usuario_email text not null,
  usuario_nombre text not null,
  usuario_rol text not null,
  modulo text not null,
  registro_id text,
  codigo_registro text,
  accion text not null,
  motivo text,
  datos_anteriores jsonb,
  datos_nuevos jsonb
);

create index if not exists idx_audit_trail_created_at on public.audit_trail (created_at desc);
create index if not exists idx_audit_trail_modulo on public.audit_trail (modulo);

alter table public.audit_trail enable row level security;

drop policy if exists "audit_trail_auth_select" on public.audit_trail;
create policy "audit_trail_auth_select" on public.audit_trail
  for select to authenticated using (auth.role() = 'authenticated');

drop policy if exists "audit_trail_auth_insert" on public.audit_trail;
create policy "audit_trail_auth_insert" on public.audit_trail
  for insert to authenticated with check (auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 6. SUPABASE STORAGE: Bucket privado 'evidencias' + Políticas RLS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('evidencias', 'evidencias', false)
on conflict (id) do nothing;

drop policy if exists "evidencias_auth_select" on storage.objects;
create policy "evidencias_auth_select" on storage.objects
  for select to authenticated
  using (bucket_id = 'evidencias' and auth.role() = 'authenticated');

drop policy if exists "evidencias_auth_insert" on storage.objects;
create policy "evidencias_auth_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'evidencias' and auth.role() = 'authenticated');

drop policy if exists "evidencias_auth_delete" on storage.objects;
create policy "evidencias_auth_delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'evidencias' and auth.role() = 'authenticated');

-- ----------------------------------------------------------------------------
-- 7. CONFIGURACIÓN POR DEFECTO: Control Documental (ISO 9001 Cláusula 7.5)
-- ----------------------------------------------------------------------------
insert into public.configuracion_listas (clave, valores)
values (
  'control_documental',
  '{
    "ficha_reclamo": {"titulo": "Reporte Oficial de Reclamo", "codigo": "FOR-GC-REC-01", "revision": "Rev. 01", "vigencia": "2026-01"},
    "matriz_reclamos": {"titulo": "Matriz de Gestión de Reclamos", "codigo": "FOR-GC-REC-02", "revision": "Rev. 01", "vigencia": "2026-01"},
    "plan_calificacion": {"titulo": "Plan Maestro de Calificación 2027", "codigo": "FOR-GC-CAL-01", "revision": "Rev. 01", "vigencia": "2026-01"},
    "materias_primas": {"titulo": "Condiciones de Materias Primas", "codigo": "FOR-GC-CAL-02", "revision": "Rev. 01", "vigencia": "2026-01"},
    "calibracion": {"titulo": "Inventario y Calibración de Equipos", "codigo": "FOR-GC-MET-01", "revision": "Rev. 01", "vigencia": "2026-01"},
    "rondas_bpm": {"titulo": "Rondas de Verificación BPM/BPD", "codigo": "FOR-GC-BPM-01", "revision": "Rev. 01", "vigencia": "2026-01"},
    "audit_trail": {"titulo": "Registro de Pista de Auditoría ALCOA+", "codigo": "FOR-GC-AUD-01", "revision": "Rev. 01", "vigencia": "2026-01"}
  }'::jsonb
)
on conflict (clave) do nothing;
