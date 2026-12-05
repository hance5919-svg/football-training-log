import type { DexieOptions } from 'dexie'

/** 일반 빌드: 브라우저 IndexedDB 사용 */
export const dexieOptions: DexieOptions = {}
export const isEphemeralStorage = false
