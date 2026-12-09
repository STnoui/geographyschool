import { defineConfig } from 'vite'

// The map kit for other sites (src/kit/map.ts, guide in docs/map-kit.md), built after the app into dist/kit with
// chunks of its own, so the app's chunks stay as they are. Served as /kit/map.js.
export default defineConfig({
  publicDir: false,
  build: {
    // maplibre-gl 6 is ES2022, and its worker is an ES module
    target: 'es2022',
    outDir: 'dist/kit',
    rolldownOptions: {
      input: 'src/kit/map.ts',
      preserveEntrySignatures: 'exports-only',
      output: {
        entryFileNames: 'map.js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'chunks/[name]-[hash][extname]',
      },
    },
  },
  worker: { format: 'es' },
  experimental: {
    // URLs in scripts resolve against the script, so the kit finds its chunks, workers and CSS from any page
    renderBuiltUrl: (_filename, { hostType }) => (hostType === 'js' ? { relative: true } : undefined),
  },
})
