
```javascript

const backendUrl = process.env.BACKEND_URL || 'http://127.0.0.1:3000';
const backend = new URL(backendUrl);
if (!['http:', 'https:'].includes(backend.protocol) || backend.username || backend.password || backend.pathname !== '/' || backend.search || backend.hash) {
  throw new Error('BACKEND_URL debe ser un origen http(s) sin ruta ni credenciales');
}
if (process.env.NODE_ENV === 'production' && (!process.env.BACKEND_URL || backend.protocol !== 'https:')) {
  throw new Error('Configura BACKEND_URL con el origen HTTPS de Render antes del build');
}
const nextConfig = {
  poweredByHeader: false,
  compiler: { removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false },
  compress: true,
  images: { formats: ['image/avif', 'image/webp'] },
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${backend.origin}/api/:path*` }];
  },
  async headers() {
    return [{ source: '/:path*', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      ...(process.env.NODE_ENV === 'production' ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
    ] }];
  },
};
export default nextConfig;

```
