// dist-preview/ 를 HTML 파일 하나로 합친다 (미리보기 링크·메신저 전송용).
// 사용: npm run build:preview && node scripts/inline-preview.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dir = 'dist-preview'
let html = readFileSync(join(dir, 'index.html'), 'utf8')
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/g, (_m, file) => `<style>${readFileSync(join(dir, file), 'utf8')}</style>`)
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/g, (_m, file) => {
  const code = readFileSync(join(dir, file), 'utf8').replace(/<\/script/gi, '<\\/script')
  return `<script type="module">${code}</script>`
})
// 단일 파일에서는 쓰지 않는 링크 제거
html = html.replace(/<link rel="(manifest|apple-touch-icon|icon|preconnect)"[^>]*>\s*/g, '')
writeFileSync(join(dir, '90plus-training-log.html'), html)
console.log(`dist-preview/90plus-training-log.html ${(html.length / 1024).toFixed(0)} KB`)
