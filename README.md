# Panel de Finanzas

Tus gastos e ingresos (personales o de tu empresa) en un panel: métricas, gastos por categoría, evolución mes a mes y gastos fijos.

**La forma fácil:** abre Claude Code en una carpeta vacía y pídele: «clona github.com/diegovasquez-ai/panel-finanzas, configúralo y déjalo corriendo». Claude Code sigue esta guía por ti.

Panel de finanzas profesional en Next.js, con los datos en una base Postgres propia.

## 🚀 Configuración Rápida

### 1. Instalar dependencias

```bash
npm install
```

### 2. Configurar la conexión a la base de datos

Crea un archivo `.env.local` en la raíz del proyecto (usa `env.example.txt` como plantilla):

```env
DATABASE_URL=postgres://usuario:password@host:5432/finanzas
```

Puedes verificar que la variable esté bien tomada con:

```bash
node check-env.js
```

### 3. Aplicar las migraciones

Los archivos de `supabase/migrations/` son SQL de Postgres plano y se aplican en orden alfabético:

```bash
psql "$DATABASE_URL" -f supabase/migrations/20260711000000_create_transactions.sql
psql "$DATABASE_URL" -f supabase/migrations/20260711010000_recurring_expenses.sql
psql "$DATABASE_URL" -f supabase/migrations/20260711020000_currency.sql
psql "$DATABASE_URL" -f supabase/migrations/20260711030000_fixed_series.sql
```

### 4. Iniciar el servidor

```bash
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

## 🗄️ Modelo de Datos

Todo vive en una única tabla, `public.transactions`:

| Columna                 | Tipo            | Notas                                                |
| ----------------------- | --------------- | ---------------------------------------------------- |
| `id`                    | `uuid`          | PK, `gen_random_uuid()` por defecto                   |
| `fecha`                 | `date`          | —                                                     |
| `tipo`                  | `text`          | `'Gasto'` o `'Ingreso'` (CHECK)                       |
| `categoria`             | `text`          | Texto libre (ej: "Publicidad", "Software")            |
| `importe`               | `numeric(14,2)` | **Siempre en CLP**                                    |
| `estado_pago`           | `boolean`       | Pagado / pendiente                                    |
| `descripcion_adicional` | `text`          | Opcional                                              |
| `recurrente`            | `boolean`       | Marca las ocurrencias de un gasto fijo                |
| `serie_id`              | `uuid`          | Agrupa las ocurrencias mensuales de un mismo gasto fijo |
| `moneda_original`       | `text`          | `'USD'` si se cargó en dólares; `null` si fue en CLP  |
| `importe_original`      | `numeric`       | Monto en la moneda original (ej: 50 USD)              |
| `tipo_cambio`           | `numeric`       | CLP por 1 USD usado en la conversión                  |
| `created_at`            | `timestamptz`   | `now()` por defecto                                   |

### Gastos fijos

La función `public.materialize_recurring()` genera las ocurrencias mensuales
faltantes de cada serie de gasto fijo hasta el mes actual. Es idempotente y se
invoca en cada lectura desde `/api/sheets/read`.

## 🎨 Características

- ✅ Dashboard con métricas clave (Balance, Ingresos, Gastos, Pendientes)
- ✅ Gráfico de evolución financiera
- ✅ Gráfico de distribución por categorías
- ✅ Tabla de transacciones con filtros y búsqueda
- ✅ Gastos fijos recurrentes con generación automática mensual
- ✅ Carga en USD con conversión automática a CLP
- ✅ Refresco automático cada 5 segundos
- ✅ Diseño premium con glassmorphism y animaciones (Framer Motion)
- ✅ Responsive (mobile, tablet, desktop)

## 🛠️ Comandos Disponibles

```bash
npm run dev          # Servidor de desarrollo
npm run build        # Build para producción
npm run start        # Servidor de producción
npm run lint         # Linter
npm run typecheck    # Verificar tipos TypeScript
```

## 🔧 Troubleshooting

### Error: "La base de datos no está configurada: falta DATABASE_URL"

`.env.local` no existe o no tiene `DATABASE_URL`. Ejecuta `node check-env.js`.

### Error de conexión (ECONNREFUSED / timeout)

- Verifica host y puerto de `DATABASE_URL`.
- Si la base corre en Coolify, la app usa el **nombre interno** del contenedor;
  desde tu máquina necesitas el puerto público de la base.

### No se muestran datos

- Confirma que las migraciones se aplicaron: `\dt public.*` en `psql`.
- Abre la consola del navegador y los logs del servidor para ver el error real.

## 📝 Personalización

### Cambiar el intervalo de actualización

En `src/app/page.tsx`, modifica el valor de `refreshInterval`:

```typescript
const { connectionStatus, refresh, isLoading } = useSheetData({
  enabled: true,
  refreshInterval: 10000, // 10 segundos
});
```

### Cambiar colores de categorías

En `src/features/sheets/store/sheets-store.ts`, modifica el objeto `CATEGORY_COLORS`:

```typescript
const CATEGORY_COLORS: Record<string, string> = {
  'Publicidad': '#3b82f6',
  'TuCategoria': '#tu-color-hex',
};
```

## 📄 Licencia

MIT
