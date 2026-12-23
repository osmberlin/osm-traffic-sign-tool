import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { getRecommendations } from './getRecommendations.js'
import { normalizeOptionalTags } from './normalizeOptionalTags.js'

export const collectOptionalTags = (signs: SignStateType[], geometry: GeometryType) => {
  const merged: { key: string; value: string }[] = []

  for (const sign of signs) {
    if (!sign.recognized) {
      continue
    }

    const recs = getRecommendations(sign, geometry)
    const { tags } = normalizeOptionalTags(recs?.optionalTags)
    merged.push(...tags)
  }

  return merged
}
