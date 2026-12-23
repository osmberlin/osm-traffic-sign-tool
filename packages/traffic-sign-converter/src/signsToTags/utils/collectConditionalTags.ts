import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import { type SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { isOpeningHoursValuePromptFormat } from '../../data-definitions/valuePromptFormats.js'
import { normalizeConditionalTimeRestriction } from '../../utils/normalizeTimeRestriction.js'
import { getRecommendations } from './getRecommendations.js'
import { signValueForTags } from './signValueForTags.js'

/**
 * The condition of a modifier sign. A custom value only replaces the number of a static condition:
 * `1053-33[12]` is `maxweightrating>12`, not `12`, and `1010-51[5]` stays `hgv`.
 */
const conditionFromModifier = (
  sign: SignStateType,
  modifierValue: string | undefined,
  modifierValueFromValuePrompt: boolean | undefined,
) => {
  const signValue = signValueForTags(sign)
  if (!signValue) return modifierValue ?? ''
  if (!modifierValue || modifierValueFromValuePrompt) return signValue

  const number = /\d+(?:[.,]\d+)?/.exec(signValue)?.[0].replace(',', '.')
  return number ? modifierValue.replace(/([<>=])\d+(?:\.\d+)?$/, `$1${number}`) : modifierValue
}

export const collectConditionalTags = (signs: SignStateType[], geometry: GeometryType) => {
  const mergedConditionalTags: Map<string, { key: string; value: string }> = new Map()

  // Handle `traffic_sign`
  // A conditional tag on a stand alone `traffic_sign` is treated like a regular tag.
  // Only once there is a modifier sign (`exception_modifier` or `condition_modifier`), the conditional syntax is applied.
  for (const sign of signs) {
    if (!sign.recognized) continue
    if (sign.kind !== 'traffic_sign') continue

    const recs = getRecommendations(sign, geometry)

    if (recs?.conditionalTags) {
      for (const conditionalTag of recs.conditionalTags) {
        mergedConditionalTags.set(conditionalTag.key, {
          key: conditionalTag.key,
          value: signValueForTags(sign) || conditionalTag.value,
        })
      }
    } else {
      const groupHasConditionModifierSign = signs.some((otherSign) => {
        if (!otherSign.recognized) return false
        return otherSign.kind === 'condition_modifier'
      })

      if (groupHasConditionModifierSign && recs?.accessTags) {
        for (const conditionalTag of recs.accessTags) {
          mergedConditionalTags.set(conditionalTag.key, {
            key: conditionalTag.key,
            // Access values like `no` are not the number on the sign
            value: conditionalTag.value,
          })
        }
      }
    }
  }

  // Handle modifier signs (`exception_modifier` and `condition_modifier`)
  for (const sign of signs) {
    if (!sign.recognized) continue
    if (sign.kind === 'traffic_sign') continue

    const recs = getRecommendations(sign, geometry)
    if (!recs) continue

    const applyModfier = !!recs.modifierValue || recs.modifierValueFromValuePrompt === true

    if (applyModfier) {
      if (sign.kind === 'condition_modifier') {
        const modifierRawValue = conditionFromModifier(
          sign,
          recs.modifierValue,
          recs.modifierValueFromValuePrompt,
        )
        const modifierValue = isOpeningHoursValuePromptFormat(sign.valuePrompt?.format ?? '')
          ? normalizeConditionalTimeRestriction(modifierRawValue)
          : modifierRawValue

        for (const [mergedKey, mergedTag] of mergedConditionalTags) {
          const key = `${mergedTag.key}:conditional`
          const value = `${mergedTag.value} @ (${modifierValue})`
          mergedConditionalTags.set(mergedKey, { key, value })
        }
      }

      if (sign.kind === 'exception_modifier') {
        const additionalTags = new Map<string, { key: string; value: string }>()

        for (const [_, mergedTag] of mergedConditionalTags) {
          const key = `${mergedTag.key}:conditional`
          const condition = conditionFromModifier(
            sign,
            recs.modifierValue,
            recs.modifierValueFromValuePrompt,
          )
          const value = `none @ (${condition})`
          additionalTags.set(key, { key, value })
        }

        for (const [key, value] of additionalTags) {
          mergedConditionalTags.set(key, value)
        }
      }
    }
  }

  return Array.from(mergedConditionalTags.values())
}
