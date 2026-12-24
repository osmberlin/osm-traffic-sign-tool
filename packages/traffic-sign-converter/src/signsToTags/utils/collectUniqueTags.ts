import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import { type SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { getRecommendations } from './getRecommendations.js'
import { collectModifierConditions } from './modifierConditions.js'
import { fillValueTemplate, signValueForTags } from './signValueForTags.js'

export const collectUniqueTags = (signs: SignStateType[], geometry: GeometryType) => {
  const mergedUniqueTags: Map<string, { key: string; value: string }> = new Map()
  const { ownTagTimes } = collectModifierConditions(signs, geometry)

  for (const sign of signs) {
    // With a time below, `collectConditionalTags` adds these tags
    if (!sign.recognized || ownTagTimes.has(sign)) continue

    const recs = getRecommendations(sign, geometry)
    if (recs?.uniqueTags) {
      for (const uniqueTag of recs.uniqueTags) {
        const template =
          'valueTemplate' in uniqueTag && uniqueTag.valueTemplate ? uniqueTag.valueTemplate : '$'
        const value =
          'value' in uniqueTag
            ? uniqueTag.value
            : fillValueTemplate(
                template,
                signValueForTags(sign) || sign.valuePrompt?.defaultValue || '',
              )

        if (!value) {
          console.warn('ERROR', Boolean(value), 'should never be empty')
        }

        mergedUniqueTags.set(uniqueTag.key, { key: uniqueTag.key, value })
      }
    }
  }

  return Array.from(mergedUniqueTags.values())
}
