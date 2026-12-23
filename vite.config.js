import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const BUILD_VERSION = String(Date.now());

function versionManifestPlugin() {
  return {
    name: 'version-manifest',
    closeBundle() {
      const out = path.resolve(process.cwd(), 'dist', 'version.json');
      fs.writeFileSync(out, JSON.stringify({ v: BUILD_VERSION }));
    },
  };
}

export default defineConfig({
  plugins: [react(), versionManifestPlugin()],
  base: './',
  define: {
    __BUILD_VERSION__: JSON.stringify(BUILD_VERSION),
  },
  build: {
    outDir: 'dist',
  },
});
