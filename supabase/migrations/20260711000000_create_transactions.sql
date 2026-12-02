-- Tabla de transacciones del Panel de Finanzas
-- Reemplaza el backend anterior de Google Sheets.

create table if not exists public.transactions (
    id                     uuid primary key default gen_random_uuid(),
    fecha                  date not null,
    tipo                   text not null check (tipo in ('Gasto', 'Ingreso')),
    categoria              text not null,
    importe                numeric(14, 2) not null,
    estado_pago            boolean not null default false,
    descripcion_adicional  text,
    created_at             timestamptz not null default now()
);

-- Índices para las consultas más frecuentes (orden por fecha, filtros por tipo)
create index if not exists transactions_fecha_idx on public.transactions (fecha desc);
create index if not exists transactions_tipo_idx  on public.transactions (tipo);

-- RLS activado. La app accede solo desde el servidor con la Service Role Key,
-- que salta RLS. Sin políticas públicas, la anon key no puede leer ni escribir.
alter table public.transactions enable row level security;
