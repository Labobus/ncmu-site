import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

import { finishBuild } from './scripts/check-links.mjs';
import { origin, indexable } from './scripts/site-url.mjs';

export default defineConfig({
  site: origin,
  // В сборку копируем только используемые медиа после генерации HTML.
  integrations: [{
    name: 'public-media',
    hooks: {
      'astro:build:done': finishBuild,
      'astro:config:setup': ({ command, updateConfig }) => {
        if (command === 'build') updateConfig({ publicDir: new URL('./.astro/empty-public/', import.meta.url) });
      },
    },
  }],
  output: 'static',
  devToolbar: { enabled: false },
  vite: { define: { 'import.meta.env.INDEXABLE': JSON.stringify(indexable) }, plugins: [tailwindcss()] },
});
