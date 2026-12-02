-- Soporte de moneda: permitir cargar en USD y guardar convertido a CLP.
-- El campo importe SIEMPRE queda en CLP (para que métricas y gráficos no cambien).
-- Estas columnas guardan, cuando aplica, el origen en USD para trazabilidad.

alter table public.transactions
    add column if not exists moneda_original  text,      -- 'USD' cuando se cargó en dólares; null si fue en CLP
    add column if not exists importe_original numeric,   -- monto en la moneda original (ej: 50 USD)
    add column if not exists tipo_cambio      numeric;   -- CLP por 1 USD usado en la conversión
