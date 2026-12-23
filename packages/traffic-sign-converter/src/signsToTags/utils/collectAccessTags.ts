import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { getRecommendations } from './getRecommendations.js'
import { uniqueArray } from './uniqueArray.js'

/** A way for pedestrians, cyclists or riders, closed for everybody else without a ban of its own. */
const isDesignatedPath = (sign: SignStateType, geometry: GeometryType) => {
  if (!sign.recognized) return false
  const { highwayValues = [], uniqueTags = [] } = getRecommendations(sign, geometry) ?? {}
  if (highwayValues.includes('bridleway')) return true
  return uniqueTags.some(
    (tag) =>
      (tag.key === 'foot' || tag.key === 'bicycle') && 'value' in tag && tag.value === 'designated',
  )
}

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

  // "Anlieger frei" next to a way for pedestrians, cyclists or riders opens this way for others, so it becomes
  // `access=destination`. Next to a sign that bans nobody (`331.1,1026-36`) or that we do not know
  // (`256,1020-30`) it says nothing about general access.
  const canOpenGeneralAccess = signs
    .filter((sign) => sign.kind === 'traffic_sign')
    .every((sign) => isDesignatedPath(sign, geometry))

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

    if (
      !hasConditionalTagProp &&
      canOpenGeneralAccess &&
      mergedAccessTags.size === 0 &&
      tags.modifierValue
    ) {
      mergedAccessTags.set('access', { key: 'access', value: tags.modifierValue })
    }
  }

  return Array.from(mergedAccessTags.values())
}
