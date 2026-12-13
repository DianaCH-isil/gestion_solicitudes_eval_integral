# Backend — Gestión de Solicitudes Académicas ISIL

Responsable: **Diana Clabel** — base, base de datos y backend en la nube.

API REST construida con **Express 5**, **Mongoose 9** y **MongoDB Atlas**. Se
despliega en **Render** y expone el health check en `/api/health`.

---

## 1. Estructura

```
backend/
├── config/database.js        Conexión a MongoDB Atlas
├── controllers/              Lógica de auth, usuarios, estudiantes y solicitudes
├── middlewares/auth.js       Verificación de JWT y roles
├── models/                   Esquemas de Mongoose
│   ├── contador.js           Contador atómico para SOL-AAAA-NNN
│   └── solicitud.js          Índice único en codigoRadicado
├── routes/                   Rutas REST
├── seed/seedData.js          Datos iniciales (solo con SEED_DB=true)
├── utils/radicado.js         Generación segura del código de radicado
├── .env.example              Nombres de variables, sin valores secretos
└── server.js                 Configuración de Express, CORS, health y arranque
```

---

## 2. Variables de entorno

Copiar `.env.example` como `.env` y completar los valores. **El archivo `.env`
no se sube a GitHub.**

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `PORT` | No | Puerto local. Render asigna el suyo automáticamente. |
| `HOST` | No | `0.0.0.0` para aceptar conexiones externas. |
| `NODE_ENV` | No | `production` en Render. |
| `MONGO_URI` | Sí | Cadena de conexión de MongoDB Atlas. |
| `JWT_SECRET` | Sí | Secreto largo y aleatorio para firmar los JWT. |
| `JWT_EXPIRES_IN` | No | Duración del token. Por defecto `2h`. |
| `FRONTEND_URL` | Sí en producción | URL pública del frontend en Vercel, sin `/` final. |
| `CORS_ORIGINS` | No | Lista separada por comas si hay más de un origen permitido. |
| `SEED_DB` | No | `true` solo para la primera carga. En producción luego `false`. |
| `SEED_PASSWORD` | Si `SEED_DB=true` | Contraseña inicial de los usuarios de prueba (mínimo 8 caracteres). |

Generar un `JWT_SECRET` seguro:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 3. MongoDB Atlas

1. Crear una cuenta en <https://www.mongodb.com/cloud/atlas> y un proyecto.
2. Crear un clúster **M0 (gratuito)** en la región más cercana.
3. En **Database Access**, crear un usuario de base de datos con rol
   `Read and write to any database`. Guardar la contraseña en un lugar seguro.
4. En **Network Access**, agregar la IP `0.0.0.0/0` para permitir el acceso
   desde Render (el plan gratuito no ofrece IP de salida fija). Es una
   configuración de evaluación; en producción se recomienda restringirla.
5. En **Database > Connect > Drivers**, copiar la cadena `mongodb+srv://...` y
   reemplazar `<password>` por la contraseña del usuario. Agregar el nombre de
   la base antes de los parámetros:

   ```
   mongodb+srv://USUARIO:PASSWORD@CLUSTER.xxxxx.mongodb.net/gestion_solicitudes?retryWrites=true&w=majority
   ```

6. Guardar esa cadena únicamente en `backend/.env` (local) y en las variables
   de entorno de Render. **Nunca en GitHub.**

### Cargar los datos iniciales

Con `MONGO_URI` y `SEED_PASSWORD` definidos en `.env`:

```bash
SEED_DB=true
SEED_PASSWORD=<TU_PASSWORD_SEGURA>
```

Luego:

```bash
npm install
npm run seed          # carga si las colecciones están vacías
npm run seed:force    # opcional: limpia y vuelve a cargar
```

Después de la primera carga, cambiar `SEED_DB=false`. El seed también se
ejecuta al arrancar el servidor, pero **solo** si `SEED_DB=true`, y no duplica
datos si las colecciones ya tienen documentos.

En Atlas se deben ver las colecciones `usuarios`, `estudiantes`,
`solicitudes` y `contadores`.

---

## 4. Despliegue en Render

1. **New > Web Service** y conectar el repositorio.
2. Configurar:
   - **Root Directory:** `backend`
   - **Runtime:** Node
   - **Build Command:** `npm ci`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. En **Environment**, agregar las variables de la tabla anterior:
   `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `FRONTEND_URL`,
   `CORS_ORIGINS` (opcional), `SEED_DB` y, si se usará el seed,
   `SEED_PASSWORD`.
4. **Deploy**.

El servidor escucha en `0.0.0.0` y usa el `PORT` que Render inyecta. El plan
gratuito suspende el servicio tras un periodo de inactividad; el primer acceso
puede tardar en responder (arranque en frío).

---

## 5. Verificación del despliegue

Reemplazar `https://TU-SERVICIO.onrender.com` por la URL real.

### Health check

```bash
curl https://TU-SERVICIO.onrender.com/api/health
```

Respuesta esperada:

```json
{
  "estado": "OK",
  "baseDeDatos": "conectada",
  "servicio": "API REST - Gestión de Solicitudes Académicas ISIL"
}
```

Si `baseDeDatos` es `desconectada`, revisar `MONGO_URI` y el acceso de red en
Atlas.

### Flujo mínimo

1. Iniciar sesión con el administrador del seed:

   ```bash
   curl -X POST https://TU-SERVICIO.onrender.com/api/auth/login \
     -H "Content-Type: application/json" \
     -d "{\"correo\":\"admin@isil.pe\",\"password\":\"TU_SEED_PASSWORD\"}"
   ```

2. Crear una solicitud con el token recibido:

   ```bash
   curl -X POST https://TU-SERVICIO.onrender.com/api/solicitudes \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer TU_TOKEN" \
     -d "{\"tipoTramite\":\"Certificado de Notas\",\"justificacion\":\"Trámite de prueba para verificar el despliegue\",\"estudianteCodigo\":\"ISIL-742910\",\"aceptaTerminos\":true}"
   ```

3. Eliminarla y volver a crear otra. El nuevo código debe ser mayor, sin
   repetirse (por ejemplo `SOL-2026-001`, `SOL-2026-002`, ...).

---

## 6. Generación del código `SOL-AAAA-NNN`

El código ya no se calcula con `countDocuments()`, porque al borrar una
solicitud el conteo bajaba y el siguiente código se repetía.

Ahora `utils/radicado.js` usa la colección `contadores`:

1. Busca el número más alto del año en `solicitudes.codigoRadicado`.
2. Actualiza el contador con una operación atómica:
   `secuencia = max(secuencia, maximo_existente) + 1`.
3. El índice `unique` de `codigoRadicado` sigue siendo la última defensa; si
   dos peticiones simultáneas intentan el mismo número, `crearSolicitud`
   reintenta hasta 5 veces.

Resultado: borrar solicitudes no reinicia el correlativo y las peticiones
concurrentes no generan códigos duplicados.

---

## 7. Evidencias para la entrega

Guardar al menos 3 capturas en `evidencias/integrante-1/`:

1. `/api/health` respondiendo `200 OK` desde la URL de Render.
2. Las colecciones y documentos visibles en MongoDB Atlas.
3. Crear una solicitud, eliminarla y crear otra, mostrando que el código
   correlativo no se repite.
4. (Opcional) Variables de entorno configuradas en Render, sin mostrar sus
   valores secretos.

---

## 8. Problemas frecuentes

| Síntoma | Causa probable | Solución |
| --- | --- | --- |
| `MONGO_URI no está definido` | Falta la variable en `.env` o Render | Configurarla y reiniciar. |
| `Could not connect to any servers in your MongoDB Atlas cluster` | IP no autorizada o contraseña incorrecta | Revisar Network Access y la cadena de conexión. |
| `/api/health` responde `503` | MongoDB desconectado | Revisar `MONGO_URI`; el servidor sigue vivo para diagnóstico. |
| Error de CORS en el navegador | El dominio de Vercel no está permitido | Agregarlo en `FRONTEND_URL` o `CORS_ORIGINS` y reiniciar. |
| El primer request tarda | Arranque en frío del plan gratuito | Esperar y reintentar; el frontend debe tener timeout amplio. |
| `SEED_PASSWORD debe tener al menos 8 caracteres` | Contraseña demasiado corta | Usar una contraseña más larga. |

---

## 9. Seguridad

- No subir `.env`, cadenas de conexión, tokens ni contraseñas.
- `helmet()` agrega cabeceras de protección y `express.json` limita el tamaño
  del cuerpo a `100kb`.
- CORS solo acepta los orígenes configurados.
- El seed exige `SEED_DB=true` y una contraseña explícita; nunca usa `123`.
- En producción, mantener `SEED_DB=false` después de la primera carga.
