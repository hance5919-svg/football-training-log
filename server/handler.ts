import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { MIN_TEAM_SIZE, parsePlayerShareFile, parseTeamShareFile } from '../src/lib/share'
import type { Store, TeamRecord } from './store'

/**
 * 90+ 훈련일지 공유 API (웹 표준 Request/Response 라 사내 Node 서버와 Vercel 함수 모두에서 쓸 수 있다).
 *
 * POST /api/teams                         → 팀 만들기: { teamCode, coachKey } (코치 키는 한 번만 보여 줌)
 * PUT  /api/teams/:code/members/:player   → 선수 익명 요약 올리기 (팀 코드만 있으면 됨)
 * GET  /api/teams/:code/members           → 코치: 선수 요약 전체 (Authorization: Bearer 코치키)
 * PUT  /api/teams/:code/team              → 코치: 팀 평균·계획 올리기 (코치키)
 * GET  /api/teams/:code/team              → 선수: 팀 평균·계획 받기 (팀 코드)
 *
 * 저장하는 것은 앱의 익명 요약 형식(화이트리스트 검증) 뿐이고, 이름·IP·기기 정보는 저장하지 않는다.
 */

const TEAM_CODE = /^T-[A-Z0-9]{6}$/
const PLAYER_CODE = /^P-[A-Z0-9]{4}$/
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const MAX_BODY = 64 * 1024
const MAX_MEMBERS = 60

function json(status: number, body: unknown, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })
}

const hash = (value: string) => createHash('sha256').update(value).digest('hex')

function teamCode(): string {
  return `T-${[...randomBytes(6)].map((byte) => CODE_CHARS[byte % CODE_CHARS.length]).join('')}`
}

function isCoach(request: Request, record: TeamRecord): boolean {
  const header = request.headers.get('authorization') ?? ''
  const key = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!key) return false
  const a = Buffer.from(hash(key))
  const b = Buffer.from(record.coachKeyHash)
  return a.length === b.length && timingSafeEqual(a, b)
}

async function readBody(request: Request): Promise<string> {
  const text = await request.text()
  if (text.length > MAX_BODY) throw new Error('요청이 너무 큽니다.')
  return text
}

export interface HandlerOptions {
  store: Store
  /** 다른 주소(예: 앱은 Vercel, API 는 사내 서버)에서 호출할 때 허용할 출처 */
  allowOrigin?: string
}

export async function handle(request: Request, { store, allowOrigin }: HandlerOptions): Promise<Response> {
  const cors: Record<string, string> = allowOrigin
    ? {
        'access-control-allow-origin': allowOrigin,
        'access-control-allow-methods': 'GET,POST,PUT,OPTIONS',
        'access-control-allow-headers': 'content-type,authorization',
      }
    : {}
  const reply = (status: number, body: unknown) => json(status, body, cors)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })

  const url = new URL(request.url)
  const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean)
  if (parts[0] !== 'api') return reply(404, { error: '없는 주소입니다.' })

  try {
    if (parts.length === 2 && parts[1] === 'health') return reply(200, { ok: true })

    if (parts[1] !== 'teams') return reply(404, { error: '없는 주소입니다.' })

    if (parts.length === 2 && request.method === 'POST') {
      let code = teamCode()
      while (await store.get(code)) code = teamCode()
      const coachKey = randomBytes(24).toString('base64url')
      await store.put({ code, coachKeyHash: hash(coachKey), createdAt: Date.now(), members: {} })
      return reply(201, { teamCode: code, coachKey })
    }

    const code = parts[2] ?? ''
    if (!TEAM_CODE.test(code)) return reply(400, { error: '팀 코드 형식이 올바르지 않습니다.' })
    const record = await store.get(code)
    if (!record) return reply(404, { error: '팀을 찾을 수 없습니다. 팀 코드를 확인하세요.' })

    if (parts[3] === 'members' && parts.length === 5 && request.method === 'PUT') {
      const player = parts[4]
      if (!PLAYER_CODE.test(player)) return reply(400, { error: '익명 코드 형식이 올바르지 않습니다.' })
      const file = parsePlayerShareFile(await readBody(request))
      if (file.playerCode !== player) return reply(400, { error: '익명 코드가 맞지 않습니다.' })
      if (!record.members[player] && Object.keys(record.members).length >= MAX_MEMBERS) return reply(409, { error: '팀 인원이 가득 찼습니다.' })
      record.members[player] = { ...file, updatedAt: Date.now() }
      await store.put(record)
      return reply(200, { ok: true })
    }

    if (parts[3] === 'members' && parts.length === 4 && request.method === 'GET') {
      if (!isCoach(request, record)) return reply(401, { error: '코치 키가 필요합니다.' })
      return reply(200, { members: Object.values(record.members) })
    }

    if (parts[3] === 'team' && parts.length === 4 && request.method === 'PUT') {
      if (!isCoach(request, record)) return reply(401, { error: '코치 키가 필요합니다.' })
      const team = parseTeamShareFile(await readBody(request))
      if (team.playerCount < MIN_TEAM_SIZE) return reply(400, { error: `선수 ${MIN_TEAM_SIZE}명 이상이어야 합니다.` })
      // 팀 파일에는 선수 코드가 들어가면 안 된다 (선수끼리 서로 알아볼 수 없도록)
      if (/P-[A-Z0-9]{4}/.test(JSON.stringify(team))) return reply(400, { error: '팀 파일에 선수 코드가 들어 있습니다.' })
      record.team = { ...team, updatedAt: Date.now() }
      await store.put(record)
      return reply(200, { ok: true })
    }

    if (parts[3] === 'team' && parts.length === 4 && request.method === 'GET') {
      if (!record.team) return reply(404, { error: '코치가 아직 팀 정보를 올리지 않았습니다.' })
      const { updatedAt: _updatedAt, ...team } = record.team
      return reply(200, team)
    }

    return reply(404, { error: '없는 주소입니다.' })
  } catch (error) {
    return reply(400, { error: error instanceof Error ? error.message : '요청을 처리하지 못했습니다.' })
  }
}
