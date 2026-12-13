import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

export default defineConfig({
  // 相對路徑：配合 hash 路由，放在 GitHub Pages 的子路徑（/The-Inner-Venture/）或 Capacitor 裡都能用。
  base: './',
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/__tests__/**/*.test.ts', 'tests/**/*.test.ts'],
  },
})
