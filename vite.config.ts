import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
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
    apply: (_config, env) => env.command === 'build' && !env.isSsrBuild && env.mode !== 'preview',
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

export default defineConfig(({ isSsrBuild, mode }) => ({
  plugins: [react(), tailwindcss(), offlineServiceWorker()],
  // 공유 API 서버(npm run build:server)는 의존성을 모두 묶어 node 하나로 실행되게 한다
  publicDir: isSsrBuild ? false : 'public',
  resolve: {
    alias: {
      // 미리보기 빌드(npm run build:preview)는 IndexedDB 가 막힌 곳에서도 메모리 저장소로 동작
      '~dexie-options': fileURLToPath(new URL(mode === 'preview' ? './src/db/dexieOptions.preview.ts' : './src/db/dexieOptions.ts', import.meta.url)),
    },
  },
  ssr: { noExternal: true },
  // 개발 중에는 npm run build:server && PORT=8787 npm run start:server 로 API 를 띄우면 /api 가 연결된다
  server: { proxy: { '/api': 'http://localhost:8787' } },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
}))
