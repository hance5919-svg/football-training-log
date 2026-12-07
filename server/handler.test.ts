import { describe, expect, it } from 'vitest'
import type { LogEntry, TeamMemberSummary } from '../src/db/types'
import { buildPlayerShareFile, buildTeamShareFile } from '../src/lib/share'
import { todayISO } from '../src/lib/date'
import { handle } from './handler'
import { MemoryStore } from './store'

const log: LogEntry = { kind: 'training', date: todayISO(), type: 'team', minutes: 60, rpe: 5, tags: [], condition: {}, mind: { emotions: [] }, createdAt: 0, updatedAt: 0 }

function call(store: MemoryStore, method: string, path: string, body?: unknown, key?: string) {
  return handle(
    new Request(`http://x${path}`, {
      method,
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      headers: key ? { authorization: `Bearer ${key}` } : {},
    }),
    { store },
  )
}

describe('share API', () => {
  it('runs the player → coach → player loop without storing names', async () => {
    const store = new MemoryStore()
    const created = await (await call(store, 'POST', '/api/teams')).json()
    expect(created.teamCode).toMatch(/^T-/)
    const codes = ['P-AAAA', 'P-BBBB', 'P-CCCC']
    for (const code of codes) {
      const file = { ...buildPlayerShareFile([log], { playerCode: code }), name: '홍길동' }
      const res = await call(store, 'PUT', `/api/teams/${created.teamCode}/members/${code}`, file)
      expect(res.status).toBe(200)
    }
    const saved = await store.get(created.teamCode)
    expect(JSON.stringify(saved)).not.toContain('홍길동')
    expect(JSON.stringify(saved)).not.toContain(created.coachKey)

    expect((await call(store, 'GET', `/api/teams/${created.teamCode}/members`)).status).toBe(401)
    expect((await call(store, 'GET', `/api/teams/${created.teamCode}/members`, undefined, 'wrong')).status).toBe(401)
    const members = (await (await call(store, 'GET', `/api/teams/${created.teamCode}/members`, undefined, created.coachKey)).json()).members
    expect(members).toHaveLength(3)

    const summaries: TeamMemberSummary[] = members.map((m: TeamMemberSummary) => ({ ...m, importedAt: 0 }))
    const team = buildTeamShareFile(summaries, undefined)
    expect((await call(store, 'PUT', `/api/teams/${created.teamCode}/team`, team)).status).toBe(401)
    expect((await call(store, 'PUT', `/api/teams/${created.teamCode}/team`, team, created.coachKey)).status).toBe(200)
    const got = await (await call(store, 'GET', `/api/teams/${created.teamCode}/team`)).json()
    expect(got.playerCount).toBe(3)
    expect(JSON.stringify(got)).not.toMatch(/P-[A-Z]{4}/)
  })

  it('rejects mismatched codes, unknown teams and team files with player codes', async () => {
    const store = new MemoryStore()
    const { teamCode, coachKey } = await (await call(store, 'POST', '/api/teams')).json()
    const file = buildPlayerShareFile([log], { playerCode: 'P-AAAA' })
    expect((await call(store, 'PUT', `/api/teams/${teamCode}/members/P-BBBB`, file)).status).toBe(400)
    expect((await call(store, 'PUT', `/api/teams/T-ZZZZZZ/members/P-AAAA`, file)).status).toBe(404)
    const bad = { format: 'ftl-team-summary', version: 1, generatedWeek: '2026-11-30', playerCount: 3, averages: { weeklyMinutes: 1 }, loadDistribution: [1, 2, 3], plan: { focus: ['P-AAAA'] } }
    expect((await call(store, 'PUT', `/api/teams/${teamCode}/team`, bad, coachKey)).status).toBe(400)
  })
})
