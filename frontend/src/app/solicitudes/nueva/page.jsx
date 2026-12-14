"use client";

// Formulario de nueva solicitud (solo estudiantes).
// El estudiante NO se envía desde aquí: el backend lo toma de la sesión.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/src/components/Navbar";
import ProtectedRoute from "@/src/components/ProtectedRoute";
import { useAuth } from "@/src/context/AuthContext";
import { crearSolicitud } from "@/src/services/api";
import { handleError } from "@/src/utils/errorHandler";

const TIPOS_TRAMITE = [
  "Revisión de Calificación Final",
  "Cancelación Extemporánea",
  "Homologación de Créditos",
  "Certificado de Notas con Apostilla",
  "Habilitación Supletoria",
  "Beca de Excelencia e Investigación",
];

const MIN_JUSTIFICACION = 20;
const MAX_JUSTIFICACION = 500;
const MAX_DETALLE = 150;

function validar({ tipoTramite, justificacion, descripcionDetalle, aceptaTerminos }) {
  const errores = {};
  if (!tipoTramite) errores.tipoTramite = "Selecciona un tipo de trámite.";
  const just = justificacion.trim();
  if (just.length < MIN_JUSTIFICACION) {
    errores.justificacion = `La justificación debe tener al menos ${MIN_JUSTIFICACION} caracteres (llevas ${just.length}).`;
  } else if (just.length > MAX_JUSTIFICACION) {
    errores.justificacion = `La justificación no puede superar ${MAX_JUSTIFICACION} caracteres.`;
  }
  if (descripcionDetalle.trim().length > MAX_DETALLE) {
    errores.descripcionDetalle = `El detalle no puede superar ${MAX_DETALLE} caracteres.`;
  }
  if (!aceptaTerminos) {
    errores.aceptaTerminos = "Debes aceptar los términos y condiciones.";
  }
  return errores;
}

function FormularioNuevaSolicitud() {
  const { usuario } = useAuth();
  const router = useRouter();

  const [tipoTramite, setTipoTramite] = useState("");
  const [descripcionDetalle, setDescripcionDetalle] = useState("");
  const [justificacion, setJustificacion] = useState("");
  const [aceptaTerminos, setAceptaTerminos] = useState(false);
  const [errores, setErrores] = useState({});
  const [errorServidor, setErrorServidor] = useState(null);
  const [exito, setExito] = useState(null);
  const [enviando, setEnviando] = useState(false);

  if (usuario && usuario.rol !== "estudiante") {
    return (
      <main className="min-h-screen bg-slate-50 text-slate-900">
        <div className="mx-auto max-w-2xl px-4 py-8">
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-800">
            Solo los estudiantes pueden crear solicitudes.{" "}
            <Link href="/solicitudes" className="underline">
              Volver al listado
            </Link>
          </div>
        </div>
      </main>
    );
  }

  async function enviar(evento) {
    evento.preventDefault();
    setErrorServidor(null);
    setExito(null);

    const nuevosErrores = validar({
      tipoTramite,
      justificacion,
      descripcionDetalle,
      aceptaTerminos,
    });
    setErrores(nuevosErrores);
    if (Object.keys(nuevosErrores).length > 0) return;

    setEnviando(true);
    try {
      const creada = await crearSolicitud({
        tipoTramite,
        descripcionDetalle: descripcionDetalle.trim() || undefined,
        justificacion: justificacion.trim(),
        aceptaTerminos: true,
      });
      setExito(
        `Solicitud radicada correctamente${
          creada?.codigoRadicado ? ` con el código ${creada.codigoRadicado}` : ""
        }. Redirigiendo al listado...`
      );
      setTimeout(() => router.push("/solicitudes"), 1500);
    } catch (err) {
      setErrorServidor(
        handleError(err, { endpoint: "/api/solicitudes", method: "POST" })
      );
      setEnviando(false);
    }
  }

  const claseCampo = (campo) =>
    `w-full rounded border px-3 py-2 text-sm ${
      errores[campo] ? "border-rose-400" : "border-slate-300"
    }`;

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <div className="mx-auto max-w-2xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-2xl font-bold">Nueva solicitud</h1>
          <p className="mt-1 text-sm text-slate-600">
            Completa los datos del trámite. Los campos con * son obligatorios.
          </p>
        </header>

        {errorServidor && (
          <div
            role="alert"
            className="mb-4 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <p className="font-semibold">
              Error {errorServidor.status ? `HTTP ${errorServidor.status}` : ""} ·{" "}
              {errorServidor.tipo}
            </p>
            <p>{errorServidor.mensaje}</p>
            {errorServidor.detalles && (
              <p className="mt-1 text-xs">Detalle: {errorServidor.detalles}</p>
            )}
          </div>
        )}

        {exito && (
          <div
            role="status"
            className="mb-4 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800"
          >
            {exito}
          </div>
        )}

        <form
          onSubmit={enviar}
          noValidate
          className="space-y-4 rounded-lg border border-slate-200 bg-white p-5"
        >
          <div>
            <label htmlFor="tipoTramite" className="mb-1 block text-xs font-medium text-slate-600">
              Tipo de trámite *
            </label>
            <select
              id="tipoTramite"
              value={tipoTramite}
              onChange={(e) => setTipoTramite(e.target.value)}
              disabled={enviando}
              aria-invalid={Boolean(errores.tipoTramite)}
              className={claseCampo("tipoTramite")}
            >
              <option value="">Selecciona una opción</option>
              {TIPOS_TRAMITE.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
            {errores.tipoTramite && (
              <p className="mt-1 text-xs text-rose-700">{errores.tipoTramite}</p>
            )}
          </div>

          <div>
            <label htmlFor="descripcionDetalle" className="mb-1 block text-xs font-medium text-slate-600">
              Detalle breve (opcional)
            </label>
            <input
              id="descripcionDetalle"
              value={descripcionDetalle}
              onChange={(e) => setDescripcionDetalle(e.target.value)}
              disabled={enviando}
              maxLength={MAX_DETALLE + 50}
              placeholder="Ej.: Curso de Programación Web II"
              className={claseCampo("descripcionDetalle")}
            />
            {errores.descripcionDetalle && (
              <p className="mt-1 text-xs text-rose-700">{errores.descripcionDetalle}</p>
            )}
          </div>

          <div>
            <label htmlFor="justificacion" className="mb-1 block text-xs font-medium text-slate-600">
              Justificación *
            </label>
            <textarea
              id="justificacion"
              rows={5}
              value={justificacion}
              onChange={(e) => setJustificacion(e.target.value)}
              disabled={enviando}
              aria-invalid={Boolean(errores.justificacion)}
              placeholder="Explica el motivo de tu solicitud"
              className={claseCampo("justificacion")}
            />
            <div className="mt-1 flex justify-between text-xs">
              <span className="text-rose-700">{errores.justificacion || ""}</span>
              <span className="text-slate-500">
                {justificacion.trim().length}/{MAX_JUSTIFICACION}
              </span>
            </div>
          </div>

          <div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => setAceptaTerminos(e.target.checked)}
                disabled={enviando}
                className="mt-0.5"
              />
              <span>
                Declaro que la información es verdadera y acepto los términos y
                condiciones del trámite. *
              </span>
            </label>
            {errores.aceptaTerminos && (
              <p className="mt-1 text-xs text-rose-700">{errores.aceptaTerminos}</p>
            )}
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={enviando || Boolean(exito)}
              className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {enviando ? "Enviando..." : "Radicar solicitud"}
            </button>
            <Link href="/solicitudes" className="text-sm text-slate-600 underline">
              Cancelar
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}

export default function NuevaSolicitudPage() {
  return (
    <ProtectedRoute>
      <Navbar />
      <FormularioNuevaSolicitud />
    </ProtectedRoute>
  );
}