import { describe, expect, test } from 'vitest'
import { deSearchSchema } from './deSearch'

describe('deSearchSchema', () => {
  test('reads bare numbers as text', () => {
    expect(deSearchSchema.parse({ signs: 240, focus: 1 })).toMatchObject({
      signs: '240',
      focus: '1',
    })
  })

  test('drops malformed values instead of throwing', () => {
    const parsed = deSearchSchema.parse({ signs: null, qa: 'foo', hold: 'x', comb: 1, qqa: [] })
    expect(parsed.signs).toBeUndefined()
    expect(parsed.qa).toBeUndefined()
    expect(parsed.hold).toBeUndefined()
    expect(parsed.comb).toBeUndefined()
    expect(parsed.qqa).toBeUndefined()
  })
})
