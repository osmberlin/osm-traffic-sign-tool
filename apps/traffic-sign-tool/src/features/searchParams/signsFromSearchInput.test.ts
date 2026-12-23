import { describe, expect, test } from 'vitest'
import { appendSigns, signsFromSearchInput } from './signsFromSearchInput'

const parts = (input: string) =>
  signsFromSearchInput(input, 'DE')?.map((sign) => sign.osmValuePart) ?? null

describe('signsFromSearchInput', () => {
  test('reads a copied traffic_sign value', () => {
    expect(parts('DE:250,1020-30,1022-10')).toEqual(['250', '1020-30', '1022-10'])
  })

  test('reads a full tag with key and several signs', () => {
    expect(parts('traffic_sign=DE:250;DE:1022-10')).toEqual(['250', '1022-10'])
  })

  test('reads a single sign id without prefix', () => {
    expect(parts(' 1020-30 ')).toEqual(['1020-30'])
  })

  test('keeps search words as search', () => {
    expect(parts('Radweg')).toBeNull()
    expect(parts('')).toBeNull()
  })

  test('keeps the search when one part is unknown', () => {
    expect(parts('DE:250,foo')).toBeNull()
  })
})

describe('appendSigns', () => {
  const append = (prev: string, next: string) =>
    appendSigns(signsFromSearchInput(prev, 'DE') ?? [], signsFromSearchInput(next, 'DE') ?? []).map(
      (sign) => sign.osmValuePart,
    )

  test('takes the signs unchanged when nothing is selected', () => {
    expect(append('', 'DE:240,1022-10;DE:241-30,1022-10')).toEqual([
      '240',
      '1022-10',
      '241-30',
      '1022-10',
    ])
  })

  test('keeps a modifier that belongs to a second sign', () => {
    expect(append('DE:240,1022-10', 'DE:241-30,1022-10')).toEqual([
      '240',
      '1022-10',
      '241-30',
      '1022-10',
    ])
  })

  test('adds a new modifier to the group of its sign', () => {
    expect(append('DE:240;DE:250', 'DE:240,1022-10')).toEqual(['240', '1022-10', '250'])
  })

  test('skips signs that are already selected', () => {
    const prev = signsFromSearchInput('DE:250', 'DE') ?? []
    const next = signsFromSearchInput('DE:250,1022-10,1022-10', 'DE') ?? []
    expect(appendSigns(prev, next).map((sign) => sign.osmValuePart)).toEqual(['250', '1022-10'])
  })
})
