import { NextResponse } from "next/server";

export function middleware(request) {
  // Un nonce nuevo para cada petición.
  const nonce = btoa(crypto.randomUUID());

  const desarrollo =
    process.env.NODE_ENV !== "production";

  const csp = [
    "default-src 'self'",

    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      desarrollo ? " 'unsafe-eval'" : ""
    }`,

    // Compatibilidad con los estilos actuales de la aplicación.
    "style-src 'self' 'unsafe-inline'",

    "img-src 'self' blob:",
    "font-src 'self'",

    `connect-src 'self' https://vitals.vercel-insights.com${
      desarrollo
        ? " ws://localhost:* ws://127.0.0.1:*"
        : ""
    }`,

    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",

    ...(desarrollo
      ? []
      : ["upgrade-insecure-requests"]),
  ].join("; ");

  // Next.js necesita recibir la CSP para aplicar el nonce
  // a sus scripts durante el renderizado dinámico.
  const requestHeaders = new Headers(request.headers);

  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // El navegador recibe y aplica esta política.
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("Cache-Control", "private, no-store");

  return response;
}

export const config = {
  matcher: [
    "/((?!api(?:/|$)|_next/static|_next/image|_vercel|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|ico|webp|woff|woff2)$).*)",
  ],
};
