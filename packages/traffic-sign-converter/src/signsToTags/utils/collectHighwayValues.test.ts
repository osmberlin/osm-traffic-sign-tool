import { expect, test } from 'vitest'
import { countryDefinitions } from '../../data-definitions/countryDefinitions.js'
import { trafficSignTagToSigns } from '../../trafficSignTagToSigns/trafficSignTagToSigns.js'
import { signsStateByDescriptiveName } from '../../utils/signsByDescriptiveName.js'
import { collectHighwayValues } from './collectHighwayValues.js'

test('collectHighwayValues', () => {
  const data = countryDefinitions.DE

  const signs = signsStateByDescriptiveName('DE', data, ['Anlieger frei'])
  expect(collectHighwayValues(signs, 'way')).toMatchObject(['residential', 'service'])
})

test.each([
  ['DE:1022-10', ['footway']],
  ['DE:239,1022-10', ['footway']],
  ['DE:267,1022-10', []],
  ['DE:250,1026-36,1022-10', ['track']],
  ['DE:240,1000-31', ['path']],
])('a modifier sign does not turn the road of its main sign into a path: %s', (value, expected) => {
  expect(collectHighwayValues(trafficSignTagToSigns(value, 'DE'), 'way')).toEqual(expected)
})
