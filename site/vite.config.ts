import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { pathToFileURL } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const pkg = path.resolve(import.meta.dirname, '../src/index.js');

// The page only needs the style list (names, titles, canvas sizes): work it out
// at build time, so the 60 sketches load only in the worker that draws them.
function styleList(): Plugin {
  const id = 'virtual:p5art-styles', resolved = '\0' + id;
  return {
    name: 'p5art-styles',
    resolveId: (s) => (s === id ? resolved : undefined),
    async load(s) {
      if (s !== resolved) return;
      this.addWatchFile(path.resolve(import.meta.dirname, '../src/sketches/index.js'));
      const { styles } = await import(`${pathToFileURL(pkg).href}?t=${Date.now()}`);
      return `export default ${JSON.stringify(styles())};`;
    },
  };
}

export default defineConfig({
  // relative paths, so the build works at https://<user>.github.io/p5art/ or any sub-path
  base: './',
  plugins: [react(), tailwindcss(), styleList()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
      // the site always uses the package's own source from this repo
      'p5art': pkg,
    },
  },
  worker: { format: 'es' },
  server: { port: 5175, fs: { allow: ['..'] } },
});
