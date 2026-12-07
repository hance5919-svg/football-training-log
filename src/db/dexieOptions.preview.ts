import type { DexieOptions } from 'dexie'
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb'

/**
 * 미리보기 빌드(claude.ai 미리보기 링크 등): 샌드박스에서 IndexedDB 를 막으면
 * 메모리 저장소로 대신 돌려 화면을 체험할 수 있게 한다. 이때는 새로고침하면 기록이 사라진다.
 */
function nativeAvailable(): boolean {
  try {
    const factory = window.indexedDB
    if (!factory) return false
    factory.open('ftl-probe')
    return true
  } catch {
    return false
  }
}

const native = nativeAvailable()
export const dexieOptions: DexieOptions = native ? {} : { indexedDB: new IDBFactory(), IDBKeyRange }
export const isEphemeralStorage = !native
