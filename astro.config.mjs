import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',
  redirects: {
    '/cooperation/': '/contacts/#cooperation',
    '/team/': '/about/#team',
  },
  devToolbar: { enabled: false },
  vite: { plugins: [tailwindcss()] },
});
