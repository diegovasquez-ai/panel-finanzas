-- Gastos fijos / recurrentes
-- Un gasto marcado como recurrente (recurrente = true) representa la ocurrencia
-- "activa" (última) de una serie mensual. La función materialize_recurring()
-- genera las ocurrencias faltantes hasta el mes actual, moviendo el flag hacia
-- adelante, de forma idempotente.

alter table public.transactions
    add column if not exists recurrente boolean not null default false;

create index if not exists transactions_recurrente_idx
    on public.transactions (recurrente) where recurrente = true;

create or replace function public.materialize_recurring()
returns integer
language plpgsql
as $$
declare
    r          record;
    d          date;
    cur_month  date := date_trunc('month', now())::date;
    created    integer := 0;
begin
    -- Serializa ejecuciones concurrentes (el polling del front puede solaparse).
    perform pg_advisory_xact_lock(778921);

    for r in
        select * from public.transactions
        where recurrente = true
          and date_trunc('month', fecha)::date < cur_month
    loop
        d := (r.fecha + interval '1 month')::date;  -- conserva el día del mes
        while date_trunc('month', d)::date <= cur_month loop
            insert into public.transactions
                (fecha, tipo, categoria, importe, estado_pago, descripcion_adicional, recurrente)
            values
                (d, r.tipo, r.categoria, r.importe, false, r.descripcion_adicional,
                 (date_trunc('month', d)::date = cur_month));  -- solo el mes actual queda como plantilla activa
            created := created + 1;
            d := (d + interval '1 month')::date;
        end loop;

        -- la fila vieja deja de ser la plantilla activa
        update public.transactions set recurrente = false where id = r.id;
    end loop;

    return created;
end;
$$;
