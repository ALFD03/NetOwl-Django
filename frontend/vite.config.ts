import { defineConfig, type ProxyOptions } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

const api: ProxyOptions = {
  target: process.env.BACKEND_URL ?? 'http://127.0.0.1:5173',
  configure(proxy) {
    proxy.on('proxyReq', (outgoing, incoming) => {
      if (incoming.headers.host) outgoing.setHeader('X-Forwarded-Host', incoming.headers.host);
    });
  },
};

const proxy = { '^/api(?:/|$)': api };

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': path.resolve(__dirname, './src') } },
  server: {
    host: '127.0.0.1',
    port: 8000,
    strictPort: true,
    proxy,
  },
  preview: {
    host: '0.0.0.0',
    allowedHosts: [process.env.FRONTEND_HOST ?? 'localhost'],
    port: 8000,
    strictPort: true,
    proxy,
    headers: {
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob:",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join('; '),
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
    },
  },
});
