import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { PlayerShareFile, TeamShareFile } from '../src/db/types'

/** 팀 하나에 저장되는 것: 코치 키의 해시, 익명 선수 요약들, 코치가 올린 팀 파일. 이름·연락처는 없다. */
export interface TeamRecord {
  code: string
  coachKeyHash: string
  createdAt: number
  members: Record<string, PlayerShareFile & { updatedAt: number }>
  team?: TeamShareFile & { updatedAt: number }
}

/** 저장소 교체 지점: 사내 서버는 파일, Vercel 로 옮길 때는 KV/DB 구현으로 바꾼다. */
export interface Store {
  get(code: string): Promise<TeamRecord | undefined>
  put(record: TeamRecord): Promise<void>
}

export class MemoryStore implements Store {
  private data = new Map<string, TeamRecord>()
  async get(code: string) {
    const record = this.data.get(code)
    return record ? structuredClone(record) : undefined
  }
  async put(record: TeamRecord) {
    this.data.set(record.code, structuredClone(record))
  }
}

/** 팀마다 JSON 파일 하나. 쓰기는 임시 파일에 쓰고 이름을 바꿔 깨지지 않게 한다. */
export class FileStore implements Store {
  constructor(private dir: string) {}
  private path(code: string) {
    return join(this.dir, `${code}.json`)
  }
  async get(code: string) {
    try {
      return JSON.parse(await readFile(this.path(code), 'utf8')) as TeamRecord
    } catch {
      return undefined
    }
  }
  async put(record: TeamRecord) {
    await mkdir(this.dir, { recursive: true })
    const tmp = `${this.path(record.code)}.${process.pid}.tmp`
    await writeFile(tmp, JSON.stringify(record))
    await rename(tmp, this.path(record.code))
  }
}
