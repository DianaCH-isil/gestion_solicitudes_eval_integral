/** @type {import('next').NextConfig} */
const esProduccion = process.env.NODE_ENV === "production";
const valorBackend = process.env.BACKEND_URL?.trim();

if (esProduccion && !valorBackend) {
  throw new Error(
    "Configura BACKEND_URL con el origen HTTPS de Render antes del build."
  );
}

const backend = new URL(
  valorBackend || "http://127.0.0.1:3000"
);

if (
  !["http:", "https:"].includes(backend.protocol) ||
  backend.username ||
  backend.password ||
  backend.pathname !== "/" ||
  backend.search ||
  backend.hash
) {
  throw new Error(
    "BACKEND_URL debe ser un origen http(s), sin ruta, parámetros ni credenciales."
  );
}

if (esProduccion && backend.protocol !== "https:") {
  throw new Error("BACKEND_URL debe usar HTTPS en producción.");
}

const nextConfig = {
  poweredByHeader: false,

  compiler: {
    removeConsole: esProduccion
      ? { exclude: ["error", "warn"] }
      : false,
  },

  compress: true,

  images: {
    formats: ["image/avif", "image/webp"],
  },

  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${backend.origin}/api/:path*`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(esProduccion
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=31536000; includeSubDomains",
                },
              ]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;
