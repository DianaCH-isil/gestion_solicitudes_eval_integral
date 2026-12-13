import Link from "next/link";
import Navbar from "@/src/components/Navbar";

export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-14">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Plataforma de Gestión de Solicitudes Académicas
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Bienvenido a la plataforma de gestión de solicitudes académicas.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/solicitudes"
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
            >
              Ver listado de solicitudes
            </Link>
          </div>
        </section>

        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Accesos principales del sistema
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-slate-700">
            <li>
              <Link
                href="/solicitudes"
                className="underline underline-offset-4 hover:text-slate-900"
              >
                Gestión y consulta de solicitudes (/solicitudes)
              </Link>
            </li>
            <li>
              <Link
                href="/login"
                className="underline underline-offset-4 hover:text-slate-900"
              >
                Autenticación y sesión (/login)
              </Link>
            </li>
          </ul>
        </section>
      </main>
    </div>
  );
}
