# Plataforma de Gestión de Solicitudes Académicas - Evaluación Integral

**Institución:** ISIL
**Asignatura:** Programación Web II (Código 30690 · Período Académico 202620)
**Evaluación:** Evaluación Integral

**Repositorio GitHub:** https://github.com/DianaCH-isil/gestion_solicitudes_eval_integral

**Frontend en Vercel:** https://gestion-solicitudes-eval-integral-f.vercel.app/

**Backend en Render:** https://gestion-solicitudes-eval-integral-backend.onrender.com

**Video público de YouTube:** https://youtu.be/8F3XjG0s1cY

## 1. Integrantes y participación

| Integrante | Correo | Rol asignado | Participación / Aporte principal |
|:--|:--|:--|:--|
| Diana Clabel | 75224086@mail.isil.pe | Integrante 1 — Base, base de datos y backend | Repositorio base con `frontend/` y `backend/`, limpieza de dependencias del backend, script `start` y `.env.example`, base de datos en MongoDB Atlas, carga de datos de prueba controlada por variables de entorno (`SEED_DB`, `SEED_PASSWORD`) y despliegue del backend en Render (`/api/health`). Evidencias en `evidencias/integrante-1/`. |
| José Miguel Pollick | 70657707@mail.isil.pe | Integrante 2 — Sesión segura y permisos | Inicio de sesión con cookie, cierre de sesión, token CSRF para las operaciones que modifican datos y control de acceso por rol, con respuestas 401 sin sesión, 403 sin permiso y rechazo sin token CSRF (`backend/`). Evidencias en `evidencias/integrante-2/`. |
| Giancarlo Quispe | 72478618@mail.isil.pe | Integrante 3 — Pantallas y flujo completo (`feature/giancarlo-cambio-estado`) | Listado de solicitudes según el rol, cambio de estado para administrador y personal, y flujo completo de las pantallas del frontend (`frontend/src/app/solicitudes/SolicitudesClient.jsx`). Evidencias en `evidencias/integrante-3/`. |
| Aaron Pereyra Cabrejos | 72623386@mail.isil.pe | Integrante 4 — Frontend en la nube y protección web | Despliegue del frontend en Vercel con sus variables de entorno, configuración de protección web (cabeceras de seguridad y CORS) y ajustes del frontend (`frontend/next.config.mjs`). Evidencias en `evidencias/integrante-4/`. |
| Roberto Palacios Lara | 76836869@mail.isil.pe | Integrante 5 — Validación, pruebas, auditoría y README (`feature/roberto-validacion-seguridad`) | Validación con express-validator en usuarios y estudiantes, límite de intentos de login con express-rate-limit, mensaje único ante credenciales incorrectas y errores sin detalles internos (`backend/`); colección de Postman (`coleccion-postman-solicitudes.json`); auditoría con Lighthouse y sus correcciones (`feature/roberto-mejoras-lighthouse`); revisión final de datos sensibles y redacción del `README.md`. También colaboró con el formulario de nueva solicitud (`frontend/src/app/solicitudes/nueva/page.jsx`, rama `feature/roberto-formulario-solicitud`). Evidencias en `evidencias/integrante-5/`. |

## 2. Descripción y objetivo

### 2.1. Descripción y problema

La "Plataforma de Gestión de Solicitudes Académicas" permite que los estudiantes registren solicitudes académicas y que el personal administrativo las revise y cambie su estado. En esta etapa final el proyecto integra un frontend en Next.js desplegado en Vercel y un backend en Express con MongoDB Atlas desplegado en Render, con sesión segura, control de permisos, validación de datos, pruebas de la API y una auditoría de calidad con Lighthouse.

### 2.2. Objetivo

Desarrollar, desplegar, validar y auditar una aplicación web completa para la gestión de solicitudes académicas, con autenticación y permisos por rol, validación de datos en el servidor, protección contra abuso en el inicio de sesión, pruebas de la API y mejoras medibles de accesibilidad, rendimiento y buenas prácticas, respaldadas con evidencias verificables.

## 3. Desarrollo y solución propuesta

El trabajo se dividió en cinco frentes coordinados sobre el mismo repositorio (`frontend/` y `backend/`):

- **Base, base de datos y backend (Diana):** API REST con Express, base de datos en MongoDB Atlas, datos de prueba controlados por variables de entorno y despliegue en Render.
- **Sesión segura y permisos (José Miguel):** inicio y cierre de sesión con cookie, token CSRF y respuestas 401 y 403 según la sesión y el rol.
- **Pantallas y flujo completo (Giancarlo):** vistas del frontend para listar solicitudes según el rol, crear una nueva y cambiar su estado.
- **Frontend en la nube y protección web (Aaron):** despliegue en Vercel y configuración de protección web.
- **Validación, pruebas y auditoría (Roberto):**
  - **Validación:** express-validator en las rutas de usuarios y estudiantes, que antes guardaban lo que llegaba. Los datos inválidos devuelven 400 con el detalle del campo.
  - **Protección del login:** express-rate-limit limita a 10 intentos por 15 minutos, y el sistema responde el mismo mensaje si falla el correo o la contraseña, para no revelar qué cuentas existen.
  - **Errores:** el servidor ya no devuelve `error.message` al cliente.
  - **Pruebas:** colección de Postman con 33 peticiones y 40 pruebas que cubren el flujo completo y los casos 400, 401 y 403.
  - **Auditoría:** Lighthouse sobre inicio, login y listado, corrección de hallazgos y nueva medición.

**Nota de seguridad y confidencialidad:** en este repositorio, en el historial, en el README y en las capturas no se publican contraseñas, tokens, cadenas de conexión ni accesos de producción.

## 4. Estructura del repositorio

```text
gestion_solicitudes_eval_integral/
├── backend/                  # API Express + MongoDB Atlas (Render)
├── frontend/                 # Aplicación Next.js (Vercel)
├── evidencias/
│   └── integrante-N/         # Capturas y reportes por integrante
├── coleccion-postman-solicitudes.json
├── .gitignore
└── README.md
```

## 5. Cómo ejecutar en local

**Requisitos:** Node.js 20 o superior y MongoDB (local o Atlas).

- **Backend:** en `backend/`, copiar `.env.example` como `.env` y completar `MONGO_URI`, `JWT_SECRET` y, para cargar datos de prueba, `SEED_DB=true` y `SEED_PASSWORD`. Luego `npm install` y `npm start` (puerto 3000).
- **Frontend:** en `frontend/`, copiar `.env.example` como `.env.local`. Luego `npm install` y `npm run dev -- -p 3001`.

**Pruebas con Postman:**

1. Importar `coleccion-postman-solicitudes.json`.
2. Abrir la colección, pestaña **Variables**, y escribir la contraseña de las cuentas de prueba en `passwordPrueba` (columna *Current value*). La contraseña no se incluye en el repositorio.
3. Ejecutar primero `0. Salud` (el servidor de Render puede tardar en despertar) y luego **Run collection**.

**Nunca subir archivos `.env`, contraseñas, tokens ni cadenas de conexión.**

## 6. Evidencias

### 6.1. Pruebas de la API con Postman

La colección se ejecutó contra el backend desplegado en Render:

| Peticiones | Pruebas | Pasadas | Falladas | Errores |
|:-:|:-:|:-:|:-:|:-:|
| 33 | 40 | 40 | 0 | 0 |

Carpetas de la colección: Salud, Login y sesión, Solicitudes como estudiante, Administrador, y Usuarios y estudiantes (validación).

### 6.2. Auditoría con Lighthouse

Medición en móvil sobre la URL de Vercel. Reportes en `evidencias/integrante-5/`.

| Página | Rendimiento | Accesibilidad | Buenas prácticas | SEO |
|:--------|:-----------:|:-------------:|:----------------:|:---:|
| Inicio  | 95 | 100 | 96 | 100 |
| Login   | 92 | 94  | 96 | 100 |
| Listado | 90 | 100 | 73 | 100 |

**Hallazgos corregidos:**

- **Login, accesibilidad (94):** los campos de correo y contraseña no tenían etiqueta asociada. Se agregaron `htmlFor` e `id` en `frontend/src/app/login/page.jsx`.
- **Todas las páginas, buenas prácticas:** la página solicitaba `/_vercel/insights/script.js`, que respondía 404. Se quitó el componente `<Analytics />` de `frontend/src/app/layout.jsx`.

**Plan breve de mejora:**

- Servir la API bajo el mismo dominio del frontend (rewrites de `/api/*` hacia Render) para eliminar las cookies de terceros que penalizan las buenas prácticas del listado (73).
- Revisar el tiempo de carga de login y listado (LCP de 2.9 s y 3.2 s), probablemente asociado a la verificación de sesión contra el backend, y mostrar el contenido sin esperar esa respuesta cuando sea posible.
- Definir `browserslist` en `frontend/package.json` para reducir unos 14 KiB de JavaScript innecesario.
- Agregar encabezados (`th` con `scope`) a la tabla del listado.
- Mantener el error 401 de `/api/auth/me` sin sesión, porque es el comportamiento esperado de la comprobación de sesión y está cubierto por la colección de Postman.

### 6.3. Capturas por integrante

Cada integrante dejó sus capturas y reportes en su carpeta `evidencias/integrante-N/`:

| Carpeta | Integrante | Contenido |
|:--|:--|:--|
| `evidencias/integrante-1/` | Diana Clabel | Evidencias de la base del repositorio, la base de datos en MongoDB Atlas y el despliegue del backend en Render. |
| `evidencias/integrante-2/` | José Miguel Pollick | Evidencias de la sesión segura y los permisos (inicio de sesión, CSRF y respuestas 401 y 403). |
| `evidencias/integrante-3/` | Giancarlo Quispe | Evidencias de las pantallas y el flujo completo, con su propio README de evidencias. |
| `evidencias/integrante-4/` | Aaron Pereyra Cabrejos | Evidencias del despliegue del frontend en Vercel y de la protección web. |
| `evidencias/integrante-5/` | Roberto Palacios Lara | Resumen de la ejecución de Postman y reportes de Lighthouse (antes y después). |

## 7. Conclusiones

- **Validación y seguridad:** validar los datos en el servidor y limitar los intentos de login reduce el riesgo de datos inválidos y de ataques de fuerza bruta, y usar un mismo mensaje ante credenciales incorrectas evita revelar qué cuentas existen.
- **Pruebas:** una colección de Postman con casos 400, 401 y 403 permite comprobar de forma repetible que el backend desplegado respeta la sesión, los permisos y las validaciones.
- **Auditoría:** medir con Lighthouse antes y después de los cambios permite comprobar con números el efecto de cada mejora y priorizar lo que queda pendiente.
- **Trabajo en equipo:** repartir responsabilidades claras sobre un mismo repositorio, cada uno en su rama y con revisión mediante Pull Request, permitió integrar backend, sesión, pantallas, despliegue y pruebas sin pisar el trabajo de los demás.

## 8. Video público de exposición

**Video público de YouTube:** https://youtu.be/8F3XjG0s1cY
