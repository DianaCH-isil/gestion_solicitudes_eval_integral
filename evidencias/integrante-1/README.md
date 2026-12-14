# Evidencias — Integrante 1 (Diana Clabel)

Bloque asignado: base, base de datos y backend en la nube.

- URL pública del backend (Render): https://gestion-solicitudes-eval-integral-backend.onrender.com
- URL pública del frontend (Vercel): https://gestion-solicitudes-eval-integral-f.vercel.app
- Base de datos remota: MongoDB Atlas — clúster `Cluster0`, base `gestion_solicitudes` (colecciones `usuarios`, `estudiantes`, `solicitudes`, `contadores`).
- Documentación de variables de entorno y despliegue: [`backend/README.md`](../../backend/README.md)

## Capturas incluidas

- `01-render-health-200.png`: `GET https://gestion-solicitudes-eval-integral-backend.onrender.com/api/health` responde `200 OK` con `"estado": "OK"`, `"baseDeDatos": "conectada"` y `"entorno": "production"`.
- `02-atlas-colecciones.png`: MongoDB Atlas mostrando la base `gestion_solicitudes` con las colecciones `contadores`, `estudiantes`, `solicitudes` y `usuarios` (8 documentos). Los hashes del campo `password` se muestran ocultos.
- `03-render-variables-entorno.png`: variables de entorno configuradas en Render (`FRONTEND_URL`, `JWT_EXPIRES_IN`, `JWT_SECRET`, `MONGO_URI`). Los valores sensibles están ocultos.
- `04-datos-vercel-en-atlas.png`: aplicación desplegada en Vercel con sesión iniciada, listado de solicitudes obtenido desde la API en Render (panel de red: `/api/auth/login`, `/api/solicitudes`, `/api/solicitudes/mias`) y MongoDB Atlas abierto con la base remota.
