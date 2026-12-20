-- ============================================================================
-- GENIACARE - GESTIÓN Y MATRIZ DE RECLAMOS
-- Esquema SQL para Supabase (PostgreSQL + Row Level Security)
-- ============================================================================
-- Instrucciones:
-- 1. En Supabase, abre el menú izquierdo > "SQL Editor" > "New query".
-- 2. Copia y pega TODO este archivo y haz clic en "Run".
-- ============================================================================

-- Extensión para UUIDs
create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TABLA PRINCIPAL: reclamos
-- ----------------------------------------------------------------------------
create table if not exists public.reclamos (
  id uuid primary key default gen_random_uuid(),
  id_caso text unique not null,
  fecha_ingreso timestamptz not null default now(),
  fecha_limite date,
  cliente_nombre text not null,
  cliente_contacto text,
  canal_ingreso text not null default 'WhatsApp',
  producto text not null,
  numero_lote text not null,
  fecha_vencimiento_lote date,
  cantidad_afectada text,
  categoria text not null,
  prioridad text not null default 'Media',
  estado text not null default 'Nuevo',
  descripcion_reclamo text,
  notas_internas text,
  resolucion_final text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Índices para búsquedas y filtros rápidos
create index if not exists idx_reclamos_estado on public.reclamos (estado);
create index if not exists idx_reclamos_prioridad on public.reclamos (prioridad);
create index if not exists idx_reclamos_numero_lote on public.reclamos (numero_lote);
create index if not exists idx_reclamos_fecha_ingreso on public.reclamos (fecha_ingreso desc);

-- ----------------------------------------------------------------------------
-- 2. FUNCIÓN Y TRIGGER PARA AUTOGENERAR id_caso (GC-YYYY-001)
-- ----------------------------------------------------------------------------
create or replace function public.generar_id_caso()
returns trigger
language plpgsql
as $$
declare
  anio text;
  max_num integer;
  nuevo_num text;
begin
  if new.id_caso is null or btrim(new.id_caso) = '' then
    anio := to_char(coalesce(new.fecha_ingreso, now()), 'YYYY');
    select coalesce(
      max(
        case
          when id_caso ~ ('^GC-' || anio || '-[0-9]+$')
          then cast(split_part(id_caso, '-', 3) as integer)
          else 0
        end
      ),
      0
    ) + 1
    into max_num
    from public.reclamos;

    nuevo_num := lpad(max_num::text, 3, '0');
    new.id_caso := 'GC-' || anio || '-' || nuevo_num;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_reclamos_id_caso on public.reclamos;
create trigger trg_reclamos_id_caso
  before insert on public.reclamos
  for each row
  execute function public.generar_id_caso();

-- ----------------------------------------------------------------------------
-- 3. FUNCIÓN Y TRIGGER PARA updated_at AUTOMÁTICO
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_reclamos_updated_at on public.reclamos;
create trigger trg_reclamos_updated_at
  before update on public.reclamos
  for each row
  execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. TABLA DE CONFIGURACIÓN / LISTAS DESPLEGABLES EDITABLES
-- ----------------------------------------------------------------------------
create table if not exists public.configuracion_listas (
  clave text primary key,
  valores jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_configuracion_updated_at on public.configuracion_listas;
create trigger trg_configuracion_updated_at
  before update on public.configuracion_listas
  for each row
  execute function public.set_updated_at();

-- Valores iniciales de listas desplegables de Geniacare
insert into public.configuracion_listas (clave, valores) values
  ('productos', '["Venda de Yeso", "Guata", "Mentol", "Otro"]'::jsonb),
  ('canales', '["WhatsApp", "Correo", "Teléfono", "Representante de Ventas"]'::jsonb),
  ('categorias', '["Calidad de Producto", "Empaque/Etiquetado", "Logística/Despacho", "Facturación"]'::jsonb),
  ('resoluciones', '["Pendiente", "Reposición", "Nota de crédito", "Descuento", "Retiro de lote", "No procede"]'::jsonb),
  ('unidades', '["Cajas", "Unidades", "Docenas", "Paquetes"]'::jsonb),
  ('branding', '{"logoUrl": ""}'::jsonb)
on conflict (clave) do nothing;

-- ----------------------------------------------------------------------------
-- 5. SEGURIDAD (ROW LEVEL SECURITY - RLS)
-- Solo usuarios autenticados pueden leer, crear, editar y eliminar registros.
-- ----------------------------------------------------------------------------
alter table public.reclamos enable row level security;
alter table public.configuracion_listas enable row level security;

-- Políticas para public.reclamos
drop policy if exists "reclamos_select_auth" on public.reclamos;
create policy "reclamos_select_auth"
  on public.reclamos for select
  to authenticated
  using (auth.role() = 'authenticated');

drop policy if exists "reclamos_insert_auth" on public.reclamos;
create policy "reclamos_insert_auth"
  on public.reclamos for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "reclamos_update_auth" on public.reclamos;
create policy "reclamos_update_auth"
  on public.reclamos for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "reclamos_delete_auth" on public.reclamos;
create policy "reclamos_delete_auth"
  on public.reclamos for delete
  to authenticated
  using (auth.role() = 'authenticated');

-- Políticas para public.configuracion_listas
drop policy if exists "config_select_auth" on public.configuracion_listas;
create policy "config_select_auth"
  on public.configuracion_listas for select
  to authenticated
  using (auth.role() = 'authenticated');

drop policy if exists "config_insert_auth" on public.configuracion_listas;
create policy "config_insert_auth"
  on public.configuracion_listas for insert
  to authenticated
  with check (auth.role() = 'authenticated');

drop policy if exists "config_update_auth" on public.configuracion_listas;
create policy "config_update_auth"
  on public.configuracion_listas for update
  to authenticated
  using (auth.role() = 'authenticated')
  with check (auth.role() = 'authenticated');

drop policy if exists "config_delete_auth" on public.configuracion_listas;
create policy "config_delete_auth"
  on public.configuracion_listas for delete
  to authenticated
  using (auth.role() = 'authenticated');
