# 🚀 Guía de Deployment en Vercel - Panel Finanzas

## ❌ Error Actual
```
Application error: a client-side exception has occurred
```

## ✅ Solución: Configurar Variables de Entorno en Vercel

### Paso 1: Acceder a la Configuración del Proyecto

1. Ve a [Vercel Dashboard](https://vercel.com/dashboard)
2. Selecciona tu proyecto **"panel-finanzas"**
3. Ve a **Settings** (Configuración)
4. En el menú lateral, selecciona **Environment Variables**

### Paso 2: Agregar las Variables de Entorno

Debes agregar **4 variables de entorno**. Aquí están los valores exactos:

#### Variable 1: GOOGLE_SERVICE_ACCOUNT_EMAIL
```
Nombre: GOOGLE_SERVICE_ACCOUNT_EMAIL
Valor: tu-cuenta@tu-proyecto.iam.gserviceaccount.com
Entornos: Production, Preview, Development (seleccionar todos)
```

#### Variable 2: GOOGLE_PRIVATE_KEY
```
Nombre: GOOGLE_PRIVATE_KEY
Valor: (ver abajo - IMPORTANTE el formato)
Entornos: Production, Preview, Development (seleccionar todos)
```

**⚠️ IMPORTANTE para GOOGLE_PRIVATE_KEY:**

Copia EXACTAMENTE este valor (incluyendo las comillas y los `\n`):

```
"-----BEGIN PRIVATE KEY-----
TU_CLAVE_PRIVADA
-----END PRIVATE KEY-----
"
```

**Nota:** Debe incluir las comillas al principio y al final, y los `\n` deben estar como texto literal (no como saltos de línea reales).

#### Variable 3: NEXT_PUBLIC_SPREADSHEET_ID
```
Nombre: NEXT_PUBLIC_SPREADSHEET_ID
Valor: TU_SPREADSHEET_ID
Entornos: Production, Preview, Development (seleccionar todos)
```

#### Variable 4: NEXT_PUBLIC_SHEET_NAME
```
Nombre: NEXT_PUBLIC_SHEET_NAME
Valor: Hoja 1
Entornos: Production, Preview, Development (seleccionar todos)
```

### Paso 3: Re-deployar el Proyecto

Después de agregar todas las variables:

1. Ve a la pestaña **Deployments**
2. Encuentra el último deployment
3. Haz clic en los tres puntos (...) a la derecha
4. Selecciona **Redeploy**
5. Asegúrate de marcar la opción **"Use existing Build Cache"** (opcional, para más rápido)
6. Haz clic en **Redeploy**

### Paso 4: Verificar el Deployment

Una vez que el deployment termine:

1. Abre tu sitio: `https://panel-finanzas.vercel.app`
2. Deberías ver el dashboard cargando correctamente
3. Verifica que los datos de Google Sheets se muestren

## 🔍 Verificación Rápida

Si después del redeploy sigues viendo el error, revisa:

1. **Logs de Vercel:**
   - Ve a tu proyecto en Vercel
   - Pestaña **Deployments**
   - Haz clic en el deployment actual
   - Ve a **Runtime Logs** para ver errores específicos

2. **Console del navegador:**
   - Abre el sitio
   - Presiona F12 (DevTools)
   - Ve a la pestaña **Console**
   - Busca mensajes de error en rojo

## 📝 Notas Importantes

- Las variables que empiezan con `NEXT_PUBLIC_` son accesibles en el cliente
- Las variables sin ese prefijo solo están disponibles en el servidor
- Vercel requiere un redeploy para que los cambios en variables de entorno tomen efecto
- El formato de `GOOGLE_PRIVATE_KEY` es crítico - debe incluir las comillas y `\n` como texto literal

## ✅ Checklist Final

- [ ] Las 4 variables están agregadas en Vercel
- [ ] Cada variable está habilitada para Production, Preview y Development
- [ ] `GOOGLE_PRIVATE_KEY` incluye las comillas y los `\n` literales
- [ ] Se hizo un redeploy después de agregar las variables
- [ ] El sitio carga sin errores
- [ ] Los datos de Google Sheets se muestran correctamente
