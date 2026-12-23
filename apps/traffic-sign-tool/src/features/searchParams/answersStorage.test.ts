import { afterEach, describe, expect, test, vi } from 'vitest'
import { readAnswersCache, writeAnswersCache } from './answersStorage'

describe('answersStorage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  test('works when storage access throws', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get: () => {
        throw new Error('SecurityError')
      },
    })

    expect(readAnswersCache('DE')).toEqual({})
    expect(() => writeAnswersCache('DE', {})).not.toThrow()
  })

  test('ignores a full storage and stored null answers', () => {
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: undefined })
    vi.stubGlobal('localStorage', {
      getItem: () => '{"version":1,"answers":null}',
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    })

    expect(readAnswersCache('DE')).toEqual({})
    expect(() => writeAnswersCache('DE', {})).not.toThrow()
  })
})
