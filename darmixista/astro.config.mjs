import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const walk = (dir) =>
  readdirSync(dir)
    .sort()
    .flatMap((n) => {
      const p = join(dir, n);
      return statSync(p).isDirectory() ? walk(p) : [p];
    });

const deskVersion = () => {
  const dir = fileURLToPath(new URL('./public/desk', import.meta.url));
  const h = createHash('sha256');
  for (const f of walk(dir)) {
    h.update(f.slice(dir.length));
    h.update(readFileSync(f));
  }
  return h.digest('hex').slice(0, 10);
};

const securityHeaders = () => ({
  name: 'security-headers',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const out = fileURLToPath(dir);
      const csp = [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://static.cloudflareinsights.com",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "media-src 'self' blob:",
        "font-src 'self' data:",
        "connect-src 'self' https://api.github.com https://cloudflareinsights.com",
        "worker-src 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
        'upgrade-insecure-requests',
      ].join('; ');
      const file = join(out, '_headers');
      if (existsSync(file)) appendFileSync(file, `\n/*\n  Content-Security-Policy: ${csp}\n`);
    },
  },
});

export default defineConfig({
  site: 'https://darmixista.dev',

  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },

  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'es',
        locales: { es: 'es-MX', en: 'en-US' },
      },
      filter: (page) => !page.includes('/404') && !page.includes('/lite'),
    }),
    securityHeaders(),
  ],

  vite: {
    plugins: [tailwindcss()],
    define: { __DESK_V__: JSON.stringify(deskVersion()) },
    build: { chunkSizeWarningLimit: 1200 },
  },
});
