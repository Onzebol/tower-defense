import { fileURLToPath } from 'node:url';
import { configDefaults, defineConfig } from 'vitest/config';
import { identity, offline } from './src/pwa/plugin';

// En `.claude/` viven los worktrees de otras sesiones. La exclusión se ancla a
// esta carpeta: un patrón `**/.claude/**` ignoraría también el propio worktree,
// cuya ruta absoluta ya contiene `.claude`.
const root = fileURLToPath(new URL('.', import.meta.url)).replaceAll('\\', '/');
const otherWorktrees = `${root}.claude/`;

export default defineConfig({
  // Rutas relativas: el juego compilado funciona en cualquier subcarpeta.
  base: './',
  plugins: [identity(), offline()],
  // Sin esto, Vite busca dependencias en todos los .html del repo.
  optimizeDeps: { entries: ['index.html'] },
  server: {
    watch: {
      ignored: (path: string) => `${path.replaceAll('\\', '/')}/`.startsWith(otherWorktrees),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    exclude: [...configDefaults.exclude, '.claude/**'],
  },
});
