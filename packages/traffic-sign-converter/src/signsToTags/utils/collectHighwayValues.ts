import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { signHasHighwayQuestion } from './collectQuestionTags.js'
import { getRecommendations } from './getRecommendations.js'
import { uniqueArray } from './uniqueArray.js'

// "Radfahrer frei" on its own stands at a footway. Next to a main sign it only says who may use the
// way: `267,1022-10` is a road, and `239,1022-10` gets its `footway` from the main sign.
const pathHighwayValues = new Set(['footway', 'path', 'cycleway'])

export const collectHighwayValues = (
  signs: SignStateType[] | undefined,
  geometry: GeometryType,
) => {
  if (!Array.isArray(signs)) return []

  const hasMainSign = signs.some((sign) => sign.kind === 'traffic_sign')

  const all: string[] = []
  for (const sign of signs) {
    if (!sign.recognized) continue
    if (signHasHighwayQuestion(sign)) continue
    const recs = getRecommendations(sign, geometry)
    if (recs?.highwayValues) {
      const isModifierOfMainSign = hasMainSign && sign.kind !== 'traffic_sign'
      all.push(
        ...recs.highwayValues.filter(
          (value) => !(isModifierOfMainSign && pathHighwayValues.has(value)),
        ),
      )
    }
  }

  const deduplicated = uniqueArray(all)

  return deduplicated
}
