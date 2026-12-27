import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, UserConfig } from 'vite';

const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycbztrVX_ZbncC5yFVmjiT7l2xo0W6-YDk7HVPX8M6icqljULCuy_CBNF8EBedRT_gE891Q/exec';

export default defineConfig((): UserConfig => {
  const gasUrl =
    process.env.VITE_GAS_URL ||
    process.env.VITE_GAS_API_URL ||
    DEFAULT_GAS_URL;

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_GAS_URL': JSON.stringify(gasUrl),
      'import.meta.env.VITE_GAS_API_URL': JSON.stringify(gasUrl),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
      cssMinify: true,
    },
    esbuild: {
      drop: ['console', 'debugger'] as ('console' | 'debugger')[],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
