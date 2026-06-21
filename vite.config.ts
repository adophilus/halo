import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { crx } from '@crxjs/vite-plugin';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const manifest = JSON.parse(
  readFileSync(resolve(__dirname, 'src/manifest.json'), 'utf-8')
);

/**
 * Intercept Node.js built-in subpath loads that browser polyfills don't support.
 * The nodePolyfills plugin rewrites e.g. `stream` → `stream-browserify`, but
 * `stream-browserify` has no `/promises` subpath. This plugin provides virtual
 * content for those non-existent paths at the `load` stage.
 */
function nodeBuiltinSubpathStubs() {
  // Patterns → stub code. Checked against the resolved file path.
  const stubs: Array<{ test: RegExp; code: string }> = [
    {
      // stream/promises and stream-browserify/promises
      test: /stream(-browserify)?\/promises$/,
      code: `
export async function pipeline(...args) {}
export async function finished(stream) {}
export default { pipeline, finished };
`,
    },
  ];

  return {
    enforce: 'pre' as const,
    name: 'node-builtin-subpath-stubs',
    load(id: string) {
      for (const { test, code } of stubs) {
        if (test.test(id)) return code;
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    crx({ manifest }),
    nodeBuiltinSubpathStubs(),
    nodePolyfills({
      // Required by 0G SDKs in browser context
      include: ['crypto', 'stream', 'util', 'buffer', 'process', 'events', 'path', 'os'],
      globals: {
        Buffer: true,
        global: true,
        process: true,
      },
    }),
  ],
  build: {
    outDir: 'dist',
    sourcemap: true,
    rollupOptions: {
      output: {
        chunkFileNames: 'assets/chunk-[hash].js',
      },
    },
  },
  resolve: {
    alias: [
      // Stub fs and all its subpaths for 0G SDKs (browser doesn't have fs)
      { find: /^fs\/?.*$/, replacement: resolve(__dirname, 'src/lib/fs-stub.js') },
    ],
  },
  server: {
    port: 5173,
    strictPort: true,
    hmr: {
      port: 5174,
    },
  },
});
