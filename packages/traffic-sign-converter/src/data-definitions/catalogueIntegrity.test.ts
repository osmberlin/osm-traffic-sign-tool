import { describe, expect, test } from 'vitest'
import { signsToTags } from '../signsToTags/signsToTags.js'
import { normalizeOptionalTags } from '../signsToTags/utils/normalizeOptionalTags.js'
import { trafficSignTagToSigns } from '../trafficSignTagToSigns/trafficSignTagToSigns.js'
import { countries, countryDefinitionMap } from './countryDefinitions.js'
import { GEOMETRY_TYPES } from './geometryTypes.js'
import type { SignType } from './TrafficSignDataTypes.js'

/** Leftovers of wiki templates and placeholders: `{{tvar`, `3=yes`, `&#124;`, `xx%`, `yes/no`, `...` (but not `24/7`) */
const malformedValue =
  /\{\{|\}\}|&#|&nbsp;|^\d=|\b(?:kl|vl)=|^\$$|\bX+\b|xx|\?|(?!^24\/7$)\b\w+\/\w+|\.\.\.$|^$|^\s|\s$/
const validKey = /^[a-zA-Z][a-zA-Z0-9_-]*(?::[a-zA-Z0-9_-]+)*$/

const recommendations = (sign: SignType) =>
  sign.tagRecommendationsByGeometry === 'none' ? [] : sign.tagRecommendationsByGeometry

const conditionalTags = (recommendation: object) =>
  'conditionalTags' in recommendation
    ? (recommendation.conditionalTags as { key: string; value: string }[])
    : []

/** Collects all problems of a catalogue, so one run shows the complete list. */
const problems = (country: (typeof countries)[number], check: (sign: SignType) => string[]) =>
  countryDefinitionMap
    .get(country)!
    .flatMap((sign) => check(sign).map((problem) => `${country}:${sign.osmValuePart} ${problem}`))

describe.each(countries)('catalogue %s', (country) => {
  test('ids are unique', () => {
    const ids = countryDefinitionMap.get(country)!.map((sign) => sign.osmValuePart)
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([])
  })

  test('every sign is recognized by its own id', () => {
    expect(
      problems(country, (sign) => {
        const parsed = trafficSignTagToSigns(`${country}:${sign.osmValuePart}`, country)
        const isSame = parsed.length === 1 && parsed[0]?.osmValuePart === sign.osmValuePart
        return isSame && parsed[0]?.recognized ? [] : [parsed.map((p) => p.osmValuePart).join('|')]
      }),
    ).toEqual([])
  })

  test('`highway` is in `highwayValues`, `signsToTags` drops it from `uniqueTags`', () => {
    expect(
      problems(country, (sign) =>
        recommendations(sign).flatMap(({ uniqueTags = [] }) =>
          uniqueTags.filter(({ key }) => key === 'highway').map(({ key }) => key),
        ),
      ),
    ).toEqual([])
  })

  test('a key has one value per recommendation, alternatives are `optionalTags`', () => {
    expect(
      problems(country, (sign) =>
        recommendations(sign).flatMap((recommendation) => {
          const keys = [
            ...(recommendation.uniqueTags ?? []),
            ...(recommendation.accessTags ?? []),
            ...conditionalTags(recommendation),
          ].map(({ key }) => key)
          return keys.filter((key, index) => keys.indexOf(key) !== index)
        }),
      ),
    ).toEqual([])
  })

  test('tags hold no wiki syntax and no placeholders', () => {
    expect(
      problems(country, (sign) => {
        const parsed = trafficSignTagToSigns(`${country}:${sign.osmValuePart}`, country)
        const output = GEOMETRY_TYPES.flatMap((geometry) => [
          ...signsToTags(parsed, country, geometry),
        ]).filter(([key]) => key !== 'traffic_sign')
        const optional = recommendations(sign).flatMap(({ optionalTags }) =>
          normalizeOptionalTags(optionalTags)
            .tags.filter(({ value }) => value !== '*')
            .map(({ key, value }) => [key, value] as const),
        )
        return [...output, ...optional]
          .flatMap(([key, value]) => [value].flat().map((single) => ({ key, value: single })))
          .filter(
            ({ key, value }) =>
              !validKey.test(key) || key.includes(':side') || malformedValue.test(value),
          )
          .map(({ key, value }) => `${key}=${value}`)
      }),
    ).toEqual([])
  })
})
