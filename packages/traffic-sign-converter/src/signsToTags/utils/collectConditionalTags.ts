import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { resolveAccessTags } from './collectAccessTags.js'
import { getRecommendations } from './getRecommendations.js'
import {
  collectModifierConditions,
  findMainSign,
  joinConditions,
  timeAlternatives,
} from './modifierConditions.js'
import { signValueForTags } from './signValueForTags.js'

export const collectConditionalTags = (signs: SignStateType[], geometry: GeometryType) => {
  const tags: { key: string; value: string }[] = []
  const { mainConditions, exceptions } = collectModifierConditions(signs, geometry)

  const addConditionalTag = (key: string, values: string[]) => {
    if (values.length) tags.push({ key: `${key}:conditional`, value: values.join('; ') })
  }

  const mainSign = findMainSign(signs)
  const mainRecs = mainSign && getRecommendations(mainSign, geometry)

  // Limits such as `maxspeed`: a condition replaces the plain tag, an exception lifts the limit.
  // Later values win, so the exceptions come last.
  if (mainSign && mainRecs?.conditionalTags) {
    for (const conditionalTag of mainRecs.conditionalTags) {
      const value = signValueForTags(mainSign) || conditionalTag.value
      const values = exceptions.flatMap((exception) => {
        const alternatives = exception.times.length ? timeAlternatives(exception.times) : [[]]
        return alternatives.map((time) => `none @ ${joinConditions([exception.value, ...time])}`)
      })

      if (mainConditions.length) {
        values.unshift(...mainConditions.map((condition) => `${value} @ ${condition}`))
      } else {
        tags.push({ key: conditionalTag.key, value })
      }
      addConditionalTag(conditionalTag.key, values)
    }
    return tags
  }

  // Access: `collectAccessTags` leaves out the keys that only apply under a condition
  const { conditionalTags } = resolveAccessTags(signs, geometry)
  for (const { key, values } of conditionalTags) {
    addConditionalTag(key, values)
  }

  return tags
}
