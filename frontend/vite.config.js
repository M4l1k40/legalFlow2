import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  // Moteur de traduction du rendu (arabe) : toutes les pages passent par src/i18n/jsx-runtime.js.
  plugins: [react({ jsxImportSource: 'legalflow-i18n' }), tailwindcss()],
  resolve: {
    alias: {
      'legalflow-i18n/jsx-dev-runtime': fileURLToPath(new URL('./src/i18n/jsx-dev-runtime.js', import.meta.url)),
      'legalflow-i18n/jsx-runtime': fileURLToPath(new URL('./src/i18n/jsx-runtime.js', import.meta.url)),
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
});
