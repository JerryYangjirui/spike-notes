import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// SpikeNotes Stage 3 — Vite + React + TS config.
export default defineConfig({
  plugins: [react()],
  // The sandbox safe-delete shim blocks `rm`/`trash` on the output dir, which
  // makes Vite's default emptyOutDir fail. Hashed asset filenames mean stale
  // files are never referenced, so turning this off is safe for QA builds.
  build: { emptyOutDir: false },
  server: { port: 5173, host: true },
  preview: {
    port: 4173,
    host: true,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  },
});
