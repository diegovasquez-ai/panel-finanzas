-- Series de gastos fijos: agrupan las ocurrencias mensuales de un mismo gasto fijo,
-- para poder separarlos de los gastos variables en CUALQUIER mes (no solo el actual).

alter table public.transactions
    add column if not exists serie_id uuid;

create index if not exists transactions_serie_idx
    on public.transactions (serie_id) where serie_id is not null;

-- Redefine materialize_recurring():
--  * TODAS las ocurrencias de una serie quedan recurrente = true.
--  * La serie se identifica por serie_id; se generan los meses faltantes desde
--    la última ocurrencia hasta el mes actual. Idempotente.
create or replace function public.materialize_recurring()
returns integer
language plpgsql
as $$
declare
    s          record;
    tmpl       record;
    d          date;
    cur_month  date := date_trunc('month', now())::date;
    created    integer := 0;
begin
    perform pg_advisory_xact_lock(778921);

    for s in
        select serie_id, max(fecha) as last_fecha
        from public.transactions
        where recurrente = true and serie_id is not null
        group by serie_id
        having date_trunc('month', max(fecha))::date < cur_month
    loop
        -- plantilla = última ocurrencia de la serie
        select * into tmpl
        from public.transactions
        where serie_id = s.serie_id and fecha = s.last_fecha
        order by created_at desc
        limit 1;

        d := (s.last_fecha + interval '1 month')::date;  -- conserva el día del mes
        while date_trunc('month', d)::date <= cur_month loop
            insert into public.transactions
                (fecha, tipo, categoria, importe, estado_pago, descripcion_adicional,
                 recurrente, serie_id, moneda_original, importe_original, tipo_cambio)
            values
                (d, tmpl.tipo, tmpl.categoria, tmpl.importe, false, tmpl.descripcion_adicional,
                 true, s.serie_id, tmpl.moneda_original, tmpl.importe_original, tmpl.tipo_cambio);
            created := created + 1;
            d := (d + interval '1 month')::date;
        end loop;
    end loop;

    return created;
end;
$$;
