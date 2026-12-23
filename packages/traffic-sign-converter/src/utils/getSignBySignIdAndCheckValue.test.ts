import { describe, expect, test } from 'vitest'
import { countryDefinitions } from '../data-definitions/countryDefinitions.js'
import { getCatalogueLookup } from './getCatalogueLookup.js'
import { getSignBySignIdAndCheckValue } from './getSignBySignIdAndCheckValue.js'

describe('getSignBySignIdAndCheckValue()', () => {
  const { signsMap } = getCatalogueLookup('DE', countryDefinitions.DE)

  test('Pick the one of one', () => {
    const sign = getSignBySignIdAndCheckValue(signsMap, '237', undefined)
    expect(sign?.osmValuePart).toMatch('237')
  })

  test('Pick the non value sign of two', () => {
    const sign = getSignBySignIdAndCheckValue(signsMap, '274.1', undefined)
    expect(sign?.osmValuePart).toMatch('274.1')
  })

  test('Pick the "with value" sign of two', () => {
    const sign = getSignBySignIdAndCheckValue(signsMap, '274.1', 44)
    expect(sign?.osmValuePart).toMatch('274.1[47]')
  })
})
