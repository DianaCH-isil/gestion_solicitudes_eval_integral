# Evidencias — Integrante 2 (José Miguel Pollick)

Bloque asignado: sesión segura y permisos.

- URL pública del backend (Render): https://gestion-solicitudes-eval-integral-backend.onrender.com
- URL pública del frontend (Vercel): https://gestion-solicitudes-eval-integral-f.vercel.app
- Código probado en local: commit `24e180a` de `main`, correspondiente al código desplegado durante la auditoría.

## Capturas incluidas
- `01-401-no-autenticado.png`: acceso a rutas protegidas sin iniciar sesión. El backend responde `401 Unauthorized`.
- `02-403-solicitud-ajena.png`: un estudiante intenta consultar una solicitud perteneciente a otro estudiante. El backend responde `403 Forbidden`.
- `03-csrf-token-invalido.png`: una petición sin el token CSRF válido es rechazada con `403 Forbidden`.
- `04-cookie-httponly.png`: DevTools muestra la cookie `token` con el atributo `HttpOnly` activado y comprueba que JavaScript no puede leer el JWT.

**Resultado de las pruebas:** 16 comprobaciones correctas y ninguna fallida.

Nota: las pruebas que requerían autenticación se realizaron en local con usuarios y solicitudes ficticias. No se utilizaron credenciales reales ni se modificaron datos de producción.