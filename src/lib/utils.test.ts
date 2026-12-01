import { describe, expect, it } from 'vitest'
import { parseList, parseLines } from './utils'

describe('utils', () => {
  it('parses comma and newline separated lists', () => {
    expect(parseList('빌드업, 역압박\n 코어')).toEqual(['빌드업', '역압박', '코어'])
  })

  it('parses line separated steps', () => {
    expect(parseLines('첫째\n둘째\n\n셋째')).toEqual(['첫째', '둘째', '셋째'])
  })
})
