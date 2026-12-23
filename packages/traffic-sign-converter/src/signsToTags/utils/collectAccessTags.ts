import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { getRecommendations } from './getRecommendations.js'
import { uniqueArray } from './uniqueArray.js'

export const collectAccessTags = (signs: SignStateType[], geometry: GeometryType) => {
  const mergedAccessTags: Map<string, { key: string; value: string }> = new Map()
  // Keys of the main sign that no modifier sign has replaced. Only those are open for a `modifierValue`:
  // in `260,1026-32,1020-30` "Anlieger frei" is an exception of the ban, not of `bus=yes`.
  const mainSignKeys = new Set<string>()

  // Handle `traffic_sign`
  for (const sign of signs) {
    if (!sign.recognized) continue
    if (sign.kind !== 'traffic_sign') continue

    const recs = getRecommendations(sign, geometry)
    if (recs?.accessTags) {
      for (const tag of recs.accessTags) {
        mainSignKeys.add(tag.key)
        mergedAccessTags.set(tag.key, { key: tag.key, value: tag.value })
      }
    }
  }

  // Handle modifier signs `exception_modifier`
  // Ignore `condition_modifier`, they are handled by `collectConditionalTags.ts`
  for (const sign of signs) {
    if (!sign.recognized) continue
    if (sign.kind === 'traffic_sign') continue
    if (sign.kind === 'condition_modifier') continue

    const tags = getRecommendations(sign, geometry)
    if (!tags) continue

    const groupHasSignWithAccessTagProp = signs.some((otherSign) => {
      if (!otherSign.recognized) return false
      if (otherSign.kind !== 'traffic_sign') return false
      const recs = getRecommendations(otherSign, geometry)
      return recs?.accessTags !== undefined
    })

    if (groupHasSignWithAccessTagProp && !!tags.modifierValue) {
      for (const [_, tag] of mergedAccessTags) {
        if (!mainSignKeys.has(tag.key)) continue
        if (tag.value === 'no') {
          mergedAccessTags.set(tag.key, { key: tag.key, value: tags.modifierValue })
        } else {
          mergedAccessTags.set(tag.key, {
            key: tag.key,
            value: uniqueArray([...tag.value.split(';'), ...tags.modifierValue.split(';')]).join(
              ';',
            ),
          })
        }
      }
    }

    if (tags.accessTags) {
      for (const tag of tags.accessTags) {
        mainSignKeys.delete(tag.key)
        mergedAccessTags.set(tag.key, { key: tag.key, value: tag.value })
      }
    }

    const hasConditionalTagProp = signs.some((otherSign) => {
      if (!otherSign.recognized) return false
      if (otherSign.kind !== 'traffic_sign') return false
      const recs = getRecommendations(otherSign, geometry)
      return recs?.conditionalTags !== undefined
    })

    // `256,1020-30`: an exception of a sign we do not know says nothing about general access
    const hasUnknownMainSign = signs.some((otherSign) => {
      return !otherSign.recognized && otherSign.kind === 'traffic_sign'
    })

    if (
      !hasConditionalTagProp &&
      !hasUnknownMainSign &&
      mergedAccessTags.size === 0 &&
      tags.modifierValue
    ) {
      mergedAccessTags.set('access', { key: 'access', value: tags.modifierValue })
    }
  }

  return Array.from(mergedAccessTags.values())
}
