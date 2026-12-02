# 🚀 Despliegue en Coolify + Supabase (self-hosted)

Guía para desplegar el **Panel de Finanzas** completo en tu servidor Coolify:
Supabase self-hosted como base de datos + la app Next.js con auto-deploy desde GitHub.

Repositorio: `diegovasquez-ai/panel-finanzas`

---

## 0. Requisitos previos

- Un **VPS** (mínimo recomendado: 2 vCPU / 4 GB RAM — Supabase self-hosted consume bastante).
- **Coolify** ya instalado en el VPS (`https://coolify.io` → instalación con 1 comando).
- Un **dominio** apuntando al VPS (opcional pero recomendado; ej: `finanzas.tudominio.com` y `supabase.tudominio.com`).
- Acceso a la cuenta de GitHub `diegovasquez-ai` (donde está el repo).

---

## 1. Desplegar Supabase (self-hosted) en Coolify

1. En Coolify: **Projects → tu proyecto → + New → Service**.
2. Busca y elige **Supabase** en la lista de servicios one-click.
3. Coolify genera automáticamente el stack (Postgres, Auth, Storage, Kong/API, Studio, etc.) y **auto-genera los secretos**. Revisa/configura estas variables antes de desplegar:

| Variable | Qué es | Nota |
|---|---|---|
| `POSTGRES_PASSWORD` | Password de la base Postgres | Auto-generada, guárdala |
| `JWT_SECRET` | Secreto que firma los tokens | Auto-generado (≥32 chars) |
| `ANON_KEY` | JWT público (rol `anon`) | Auto-generado a partir del JWT_SECRET |
| `SERVICE_ROLE_KEY` | JWT secreto (rol `service_role`) | **Este lo usa la app** |
| `DASHBOARD_USERNAME` / `DASHBOARD_PASSWORD` | Login del Studio | Para entrar a la UI de Supabase |
| `SITE_URL` / `API_EXTERNAL_URL` / `SUPABASE_PUBLIC_URL` | URLs públicas | Ponles tu dominio de Supabase |

4. Asigna el dominio del **API/Kong** (puerto interno `8000`), por ejemplo `https://supabase.tudominio.com`. Esa es tu **`SUPABASE_URL`**.
5. **Deploy**. Espera a que todos los contenedores queden en verde (healthy).

> 🔑 Cuando termine, copia dos valores del servicio:
> - **`SUPABASE_URL`** → la URL pública del API (Kong). Ej: `https://supabase.tudominio.com`
> - **`SERVICE_ROLE_KEY`** → está en las variables de entorno del servicio en Coolify.

---

## 2. Crear la tabla `transactions`

La migración ya está en el repo: [`supabase/migrations/20260711000000_create_transactions.sql`](supabase/migrations/20260711000000_create_transactions.sql).

**Opción A — Supabase Studio (más fácil):**
1. Entra al Studio: `https://supabase.tudominio.com` (usuario/pass del `DASHBOARD_*`).
2. **SQL Editor → New query**.
3. Pega el contenido del archivo de migración y **Run**.

**Opción B — psql / terminal del servidor:**
```bash
# Dentro del contenedor de Postgres de Supabase (o con la connection string)
psql "$DATABASE_URL" -f supabase/migrations/20260711000000_create_transactions.sql
```

Verifica que exista la tabla `public.transactions` con las columnas:
`id, fecha, tipo, categoria, importe, estado_pago, descripcion_adicional, created_at`.

---

## 3. Desplegar la app Next.js en Coolify

1. Coolify: **+ New → Application → Public/Private Repository (GitHub)**.
2. Conecta GitHub (**GitHub App** de Coolify) y elige el repo **`diegovasquez-ai/panel-finanzas`**, branch **`main`**.
3. **Build Pack**: elige **Dockerfile** (Coolify detecta el `Dockerfile` de la raíz automáticamente).
4. **Port**: `3000` (el contenedor expone y escucha en 3000).
5. **Environment Variables** — agrega estas dos (marca como *build-time NO*, son runtime):

   ```env
   SUPABASE_URL=https://supabase.tudominio.com
   SUPABASE_SERVICE_ROLE_KEY=el_service_role_key_del_paso_1
   ```

   > 💡 Si la app y Supabase están en el **mismo proyecto/red de Coolify**, puedes usar la
   > URL interna del servicio Kong (ej: `http://supabase-kong:8000`) en vez del dominio
   > público — es más rápido y no sale a internet. Si no, usa el dominio público.

6. Asigna el dominio de la app, ej: `https://finanzas.tudominio.com`.
7. **Deploy**. Coolify construye la imagen con el Dockerfile (build standalone) y la levanta.

Con esto, cada `git push` a `main` dispara un **auto-deploy** (si activas el webhook en Coolify, que es el default al conectar GitHub).

---

## 4. Verificar

1. Abre `https://finanzas.tudominio.com`.
2. El indicador de conexión (arriba a la derecha) debería decir **“Conectado”** en verde.
3. Pulsa el botón **+** (abajo a la derecha) y crea una transacción de prueba.
4. Debe aparecer en la tabla y en las métricas; recarga y confirma que persiste (está en Supabase).
5. Prueba **eliminar** una transacción (papelera → confirmar).

---

## 5. Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| “Desconectado” / error `Supabase no está configurado` | Faltan env vars | Revisa `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` en Coolify y redeploy |
| Error 500 al leer/crear | La tabla no existe o RLS bloquea | Corre la migración del paso 2. La app usa `service_role` (salta RLS); verifica que la key sea la de `service_role`, no la `anon` |
| `fetch failed` desde la app | URL interna mal / red distinta | Usa el dominio público de Supabase, o pon ambos en el mismo proyecto de Coolify |
| La app no arranca | Puerto mal | Debe ser `3000` |
| Build falla | — | Revisa logs de build en Coolify; el `Dockerfile` usa `npm install` (no requiere lockfile) |

---

## Notas de arquitectura

- Toda la comunicación con Supabase ocurre **en el servidor** (rutas API en `src/app/api/sheets/*`),
  usando la **Service Role Key**. Nunca se expone al navegador.
- La tabla tiene **RLS activado sin políticas públicas**: la `anon key` no puede leer/escribir,
  solo el backend con `service_role`.
- Los nombres de rutas/carpeta `sheets` son **legado** del backend anterior (Google Sheets);
  hoy apuntan a Supabase. Se pueden renombrar más adelante si se quiere.
