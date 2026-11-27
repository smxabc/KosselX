import { defineConfig } from 'astro/config';

import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readCatalog } from '../../scripts/catalog-lib.ts';

// Validate every build entry point, including direct Astro invocations.
readCatalog(fileURLToPath(new URL('../../', import.meta.url)));
for (const value of [process.env.PUBLIC_SITE_URL, process.env.PUBLIC_REPOSITORY_URL]) {
  if (!value) continue;
  const target = new URL(value);
  if (target.protocol !== 'https:' || target.username || target.password || target.search || target.hash) {
    throw new Error('Public configuration requires an approved HTTPS URL without credentials, query or fragment.');
  }
}

const buildMetadata = new URL('./.astro/', import.meta.url);

export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || undefined,
  output: 'static',
  devToolbar: { enabled: false },
  trailingSlash: 'ignore',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  vite: {
    build: { assetsInlineLimit: 0 },
    plugins: [{
      name: 'kosselx:browser-bundle-inventory',
      apply: 'build',
      applyToEnvironment: (environment) => environment.name === 'client',
      generateBundle(_options, bundle) {
        const chunks = Object.values(bundle).flatMap((entry) => entry.type === 'chunk'
          ? [{
              file: entry.fileName,
              modules: entry.moduleIds,
              sha256: createHash('sha256').update(entry.code).digest('hex'),
            }]
          : []);
        mkdirSync(buildMetadata, { recursive: true });
        writeFileSync(new URL('browser-modules.json', buildMetadata), JSON.stringify(chunks));
      },
    }],
  },
});
