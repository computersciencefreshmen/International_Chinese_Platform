import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

export default defineConfig(({ mode }) => ({
  plugins: [
    vue(),
    AutoImport({
      resolvers: [ElementPlusResolver()]
    }),
    Components({
      resolvers: [ElementPlusResolver({ importStyle: 'css' })]
    }),
    ...(mode === 'development' ? [vueDevTools()] : [])
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  },
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:7777',
      '/uploads': 'http://127.0.0.1:7777',
      '/ws': {
        target: 'ws://127.0.0.1:7777',
        ws: true
      }
    }
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.replace(/\\/g, '/')
          if (normalized.includes('/src/i18n/locales/')) {
            if (
              normalized.endsWith('.zh.json') ||
              normalized.endsWith('/zh.json')
            ) {
              return 'locale-zh'
            }
            if (
              normalized.endsWith('.en.json') ||
              normalized.endsWith('/en.json')
            ) {
              return 'locale-en'
            }
          }
          if (!normalized.includes('node_modules')) return undefined
          if (
            normalized.includes('/vue/') ||
            normalized.includes('vue-router') ||
            normalized.includes('/pinia/') ||
            normalized.includes('vue-i18n')
          ) {
            return 'vue-vendor'
          }
          if (normalized.includes('/axios/')) {
            return 'http-vendor'
          }
          return undefined
        }
      }
    }
  }
}))
