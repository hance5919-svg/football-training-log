import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * 오프라인 지원: 빌드 결과물 목록을 담은 서비스 워커(sw.js)를 만든다.
 * 앱을 한 번 열면 모든 화면 파일이 기기에 저장되어 인터넷 없이도 동작한다.
 */
function offlineServiceWorker(): Plugin {
  return {
    name: 'ftl-offline-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      const files = Object.keys(bundle).filter((name) => !name.endsWith('.map'))
      const assets = ['/', '/index.html', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png', '/icons/icon-512.png']
      const precache = [...new Set([...assets, ...files.map((name) => `/${name}`)])]
      const version = createHash('sha256').update(precache.join('|')).digest('hex').slice(0, 10)
      const template = readFileSync(new URL('./pwa/sw-template.js', import.meta.url), 'utf8')
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(precache)),
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), offlineServiceWorker()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
})
