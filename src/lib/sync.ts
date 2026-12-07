import type { PlayerShareFile, Profile, TeamShareFile } from '../db/types'
import { parsePlayerShareFile, parseTeamShareFile } from './share'

/**
 * 팀 공유 서버와 주고받기. 서버에는 앱이 만든 익명 요약만 보낸다.
 * 인터넷이 없으면 에러를 던지고, 화면은 파일 공유 방식을 그대로 쓸 수 있다.
 */
type Conn = Pick<Profile, 'serverUrl' | 'teamCode' | 'coachKey'>

function base(conn: Conn): string {
  const url = (conn.serverUrl ?? '').trim().replace(/\/+$/, '')
  return `${url}/api`
}

async function request<T>(conn: Conn, path: string, init: RequestInit = {}, coach = false): Promise<T> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) throw new Error('오프라인이에요. 인터넷이 연결되면 다시 시도하세요.')
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (coach) {
    if (!conn.coachKey) throw new Error('코치 키가 없습니다. 설정에서 팀을 만들거나 코치 키를 입력하세요.')
    headers.authorization = `Bearer ${conn.coachKey}`
  }
  let response: Response
  try {
    response = await fetch(`${base(conn)}${path}`, { ...init, headers })
  } catch {
    throw new Error('서버에 연결할 수 없어요. 서버 주소를 확인하세요.')
  }
  const body = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) throw new Error(body.error ?? `서버 오류 (${response.status})`)
  return body as T
}

function needTeam(conn: Conn): string {
  if (!conn.teamCode) throw new Error('팀 코드가 없습니다. 설정에서 팀 코드를 입력하세요.')
  return conn.teamCode
}

export async function createTeam(conn: Conn): Promise<{ teamCode: string; coachKey: string }> {
  return request(conn, '/teams', { method: 'POST' })
}

export async function uploadPlayerSummary(conn: Conn, file: PlayerShareFile): Promise<void> {
  await request(conn, `/teams/${needTeam(conn)}/members/${file.playerCode}`, { method: 'PUT', body: JSON.stringify(file) })
}

export async function fetchTeam(conn: Conn): Promise<TeamShareFile> {
  const data = await request<unknown>(conn, `/teams/${needTeam(conn)}/team`)
  return parseTeamShareFile(JSON.stringify(data))
}

export async function fetchMembers(conn: Conn): Promise<PlayerShareFile[]> {
  const data = await request<{ members: unknown[] }>(conn, `/teams/${needTeam(conn)}/members`, {}, true)
  return data.members.map((member) => parsePlayerShareFile(JSON.stringify(member)))
}

export async function uploadTeam(conn: Conn, file: TeamShareFile): Promise<void> {
  await request(conn, `/teams/${needTeam(conn)}/team`, { method: 'PUT', body: JSON.stringify(file) }, true)
}
