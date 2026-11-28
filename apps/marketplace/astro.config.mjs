import { defineConfig } from 'astro/config';

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { marketplaceCatalogMode, readCatalog, selectMarketplaceCatalog } from '../../scripts/catalog-lib.ts';
import { localizeStatic } from '../../scripts/localize-static.ts';

// Validate every build entry point, including direct Astro invocations.
const checkout = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
const mode = marketplaceCatalogMode();
const catalog = selectMarketplaceCatalog(readCatalog(checkout), mode);
for (const value of [process.env.PUBLIC_SITE_URL, process.env.PUBLIC_REPOSITORY_URL]) {
  if (!value) continue;
  const target = new URL(value);
  if (target.protocol !== 'https:' || target.username || target.password || target.search || target.hash) {
    throw new Error('Public configuration requires an approved HTTPS URL without credentials, query or fragment.');
  }
}

if (
  process.env.PUBLIC_SITE_URL &&
  new URL(process.env.PUBLIC_SITE_URL).origin === 'https://kosselx.pages.dev' &&
  mode !== 'live'
) {
  throw new Error('The KosselX production origin requires PUBLIC_CATALOG_MODE=live.');
}

const buildMetadata = new URL('./.astro/', import.meta.url);
const resolveAstro = createRequire(import.meta.url).resolve;
const resolveVite = createRequire(resolveAstro('astro/package.json')).resolve;

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || undefined,
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  integrations: [{
    name: 'kosselx:localization',
    hooks: {
      'astro:build:done': ({ dir }) => localizeStatic(dir, process.env.PUBLIC_SITE_URL ? new URL(process.env.PUBLIC_SITE_URL).origin : undefined),
    },
  }],
  vite: {
    define: {
      __KOSSELX_CHECKOUT_ROOT__: JSON.stringify(checkout),
      __KOSSELX_CATALOG_MODE__: JSON.stringify(mode),
      __KOSSELX_ACTIVE_PRODUCTS__: JSON.stringify(catalog.products),
    },
    build: { assetsInlineLimit: 0 },
    plugins: [{
      name: 'kosselx:browser-bundle-inventory',
      apply: 'build',
      applyToEnvironment: (environment) => environment.name === 'client',
      writeBundle(options, bundle) {
        const chunks = Object.values(bundle).flatMap((entry) => entry.type === 'chunk'
          ? [{
              file: entry.fileName,
              modules: entry.moduleIds.map((id) => id.startsWith('\0vite/') ? resolveVite('vite/package.json') : id),
              sha256: createHash('sha256').update(readFileSync(resolve(options.dir, entry.fileName))).digest('hex'),
            }]
          : []);
        mkdirSync(buildMetadata, { recursive: true });
        writeFileSync(new URL('browser-modules.json', buildMetadata), JSON.stringify(chunks));
      },
    }],
  },
});
