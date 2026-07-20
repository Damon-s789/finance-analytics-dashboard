import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/finance-analytics-dashboard/',
  cacheDir: '.vite-cache',
  plugins: [react()],
  optimizeDeps: {
    entries: ['index.html'],
    include: ['react', 'react-dom/client', 'framer-motion', 'recharts', 'lucide-react'],
  },
});