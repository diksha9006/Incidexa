import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // strictPort: if 5173 is busy, stop with an error instead of silently using another
  // port (the backend only allows http://localhost:5173 by default, see CLIENT_URL).
  server: { port: 5173, strictPort: true },
});
