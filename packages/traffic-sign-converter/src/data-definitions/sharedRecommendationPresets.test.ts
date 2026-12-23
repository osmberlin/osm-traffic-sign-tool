import { describe, expect, test } from 'vitest'
import {
  sharedAccessBanRecommendation,
  sharedParkingRestrictionRecommendation,
  sharedPriorityRecommendation,
  sharedSegregatedFootCyclePathRecommendation,
} from './sharedRecommendationPresets.js'

describe('sharedRecommendationPresets', () => {
  test('sharedSegregatedFootCyclePathRecommendation includes segregated=yes', () => {
    const recs = sharedSegregatedFootCyclePathRecommendation()
    expect(recs[0]?.uniqueTags).toEqual(
      expect.arrayContaining([
        { key: 'bicycle', value: 'designated' },
        { key: 'foot', value: 'designated' },
        { key: 'segregated', value: 'yes' },
      ]),
    )
  })

  test('sharedAccessBanRecommendation maps vehicle ban', () => {
    const recs = sharedAccessBanRecommendation('vehicle')
    expect(recs[0]?.accessTags).toEqual([{ key: 'vehicle', value: 'no' }])
  })

  test.each(['stop', 'give_way'] as const)(
    'sharedPriorityRecommendation tags highway=%s',
    (kind) => {
      expect(sharedPriorityRecommendation(kind)).toEqual([
        { geometries: ['node'], highwayValues: [kind] },
      ])
    },
  )

  test('sharedParkingRestrictionRecommendation uses the parking:<side>:restriction scheme', () => {
    const recs = sharedParkingRestrictionRecommendation('no_stopping')
    expect(recs[0]?.uniqueTags).toEqual([
      { key: 'parking:right:restriction', value: 'no_stopping' },
    ])
  })
})
