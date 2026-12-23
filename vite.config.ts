import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  plugins: [react()],
  resolve: {
    dedupe: ['three', 'react', 'react-dom'],
    // Only the production bundler needs the individual modules for shader splitting.
    alias:
      command === 'build'
        ? [{ find: /^three$/, replacement: fileURLToPath(import.meta.resolve('three/src/Three.js')) }]
        : [],
  },
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.worktrees/**', '**/studio/**', '**/api/**'],
    },
    watch: { ignored: ['**/.worktrees/**', '**/studio/**'] },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/src/renderers/shaders/ShaderChunk/')) return 'three-shaders'
        },
      },
    },
  },
}))
