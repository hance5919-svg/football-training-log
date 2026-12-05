import { createServer } from 'node:http'
import { Readable } from 'node:stream'
import { handle } from './handler'
import { FileStore } from './store'

/** 사내 테스트 서버용 실행 파일: PORT, DATA_DIR, ALLOW_ORIGIN 환경변수로 설정 */
const port = Number(process.env.PORT ?? 8787)
const store = new FileStore(process.env.DATA_DIR ?? './server-data')
const allowOrigin = process.env.ALLOW_ORIGIN || undefined

createServer(async (req, res) => {
  try {
    const url = `http://${req.headers.host ?? 'localhost'}${req.url ?? '/'}`
    const hasBody = req.method !== 'GET' && req.method !== 'HEAD'
    const request = new Request(url, {
      method: req.method,
      headers: req.headers as Record<string, string>,
      body: hasBody ? (Readable.toWeb(req) as ReadableStream) : undefined,
      duplex: 'half',
    } as RequestInit)
    const response = await handle(request, { store, allowOrigin })
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch {
    res.writeHead(500, { 'content-type': 'application/json' })
    res.end('{"error":"서버 오류"}')
  }
}).listen(port, () => {
  console.log(`90+ share API on :${port}`)
})
