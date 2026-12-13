// ESM build — includes React wrappers, React is external (peer dep)
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      // three is a peer dependency: never bundle it, or apps end up with two copies
      external: (id) =>
        ['react', 'react/jsx-runtime', 'react-dom'].includes(id) ||
        id === 'three' ||
        id.startsWith('three/'),
    },
  },
});
