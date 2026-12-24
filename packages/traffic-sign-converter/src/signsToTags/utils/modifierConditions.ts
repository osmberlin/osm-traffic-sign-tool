import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { isOpeningHoursValuePromptFormat } from '../../data-definitions/valuePromptFormats.js'
import { normalizeConditionalTimeRestriction } from '../../utils/normalizeTimeRestriction.js'
import { getRecommendations } from './getRecommendations.js'
import { signValueForTags } from './signValueForTags.js'
import { uniqueArray } from './uniqueArray.js'

/** The recognized main sign of a sign group, each group has at most one main sign. */
export const findMainSign = (signs: SignStateType[]) => {
  for (const sign of signs) {
    if (sign.recognized && sign.kind === 'traffic_sign') return sign
  }
  return undefined
}

type Condition = { text: string; type: 'time' | 'limit' | 'other' }

const hasTimePrompt = (sign: SignStateType) => {
  return sign.recognized && isOpeningHoursValuePromptFormat(sign.valuePrompt?.format ?? '')
}

/**
 * The condition of a modifier sign, `undefined` when it has none. A custom value only replaces the
 * number of a static condition: `1053-33[12]` is `maxweightrating>12`, not `12`, and `1010-51[5]`
 * stays `hgv`.
 */
const modifierCondition = (sign: SignStateType, geometry: GeometryType): Condition | undefined => {
  if (!sign.recognized || sign.kind === 'traffic_sign') return undefined

  const { modifierValue, modifierValueFromValuePrompt } = getRecommendations(sign, geometry) ?? {}
  if (!modifierValue && !modifierValueFromValuePrompt) return undefined

  const signValue = signValueForTags(sign)
  let text = modifierValue ?? ''
  if (signValue && (!modifierValue || modifierValueFromValuePrompt)) {
    text = signValue
  } else if (signValue) {
    const number = /\d+(?:[.,]\d+)?/.exec(signValue)?.[0].replace(',', '.')
    text = number ? text.replace(/([<>=])\d+(?:\.\d+)?$/, `$1${number}`) : text
  }

  if (hasTimePrompt(sign)) text = normalizeConditionalTimeRestriction(text)
  if (!text.trim()) return undefined

  if (hasTimePrompt(sign)) return { text, type: 'time' }
  if (/[<>=]/.test(text) || text === 'wet') return { text, type: 'limit' }
  if (/\b(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)\b|\d:\d\d/.test(text)) return { text, type: 'time' }
  return { text, type: 'other' }
}

/** `(hgv AND 16:00-18:00)`; a list such as `Mo-Sa;PH off` needs its own parentheses next to others */
export const joinConditions = (conditions: string[]) => {
  const unique = uniqueArray(conditions)
  if (unique.length === 1) return `(${unique[0]})`
  return `(${unique.map((text) => (text.includes(';') ? `(${text})` : text)).join(' AND ')})`
}

/**
 * Several times as alternatives, each is a list of conditions that apply together: `[6-9]` and `[16-18]`
 * can never apply at once, but days such as "Mo-Fr" limit the times next to them.
 */
export const timeAlternatives = (times: string[]) => {
  const hours = times.filter((time) => /\d:\d\d/.test(time))
  const days = times.filter((time) => !hours.includes(time))
  if (!hours.length) return days.map((day) => [day])
  if (!days.length) return hours.map((time) => [time])
  return days.flatMap((day) => hours.map((time) => [day, time]))
}

/**
 * Assigns the conditions of a sign group (one main sign plus modifier signs).
 *
 * - `mainConditions` limit the main sign: `260,1040-30[22-6]` is a ban at night. Time and
 *   weight have to apply together; vehicle classes are alternatives, so each is a condition of its own.
 * - `exceptions` are the `modifierValue`s of the exceptions with the time that limits them:
 *   `260,1026-35,1040-30[6-10]` is a ban with deliveries allowed in the morning.
 *
 * A time limits the exception right above it only for deliveries, and next to signs without a ban
 * (pedestrian zone). For other exceptions, `260,1020-30,1040-30[22-6]` is a ban at night which does
 * not apply to residents. A vehicle class below an exception of a ban can mean either, so it is left out.
 *
 * `ownTagTimes` is the same for exceptions that bring their own tags instead of a `modifierValue`:
 * `242.1,1022-10,1040-30[18-10]` allows bicycles only at night.
 */
export const collectModifierConditions = (signs: SignStateType[], geometry: GeometryType) => {
  const mainSign = findMainSign(signs)
  const mainRecs = mainSign && getRecommendations(mainSign, geometry)
  const mainSignHasLimit = Boolean(mainRecs?.accessTags?.length || mainRecs?.conditionalTags)

  const vehicleClasses: string[] = []
  const limits: string[] = []
  const times: string[] = []
  const exceptions: { sign: SignStateType; value: string; times: string[] }[] = []
  let currentException: (typeof exceptions)[number] | undefined
  const ownTagTimes = new Map<SignStateType, string[]>()
  let currentOwnTagSign: SignStateType | undefined

  for (const sign of signs) {
    const condition = modifierCondition(sign, geometry)
    // Signs without a condition such as "Radfahrer frei" can stand between an exception and its time
    if (!condition) {
      if (sign.recognized && sign.kind === 'exception_modifier' && !mainSignHasLimit) {
        // Direction arrows (`1000-30`, `oneway=no`) are exceptions too, but a time never belongs to them
        const { uniqueTags = [] } = getRecommendations(sign, geometry) ?? {}
        const isArrow = uniqueTags.some((tag) => tag.key.startsWith('oneway'))
        currentOwnTagSign = isArrow ? undefined : sign
      }
      continue
    }
    if (condition.type !== 'time') currentOwnTagSign = undefined
    if (mainSignHasLimit && condition.type !== 'time') currentException = undefined

    if (sign.kind === 'exception_modifier') {
      currentException = { sign, value: condition.text, times: [] }
      exceptions.push(currentException)
      continue
    }

    const isLimitOfException =
      !mainSignHasLimit || currentException?.value.split(';').includes('delivery')

    if (condition.type === 'time' && currentOwnTagSign) {
      const ownTimes = ownTagTimes.get(currentOwnTagSign) ?? []
      ownTagTimes.set(currentOwnTagSign, [...ownTimes, condition.text])
    }

    if (condition.type === 'time' && currentException && isLimitOfException) {
      currentException.times.push(condition.text)
    } else if (condition.type === 'time') {
      times.push(condition.text)
    } else if (condition.type === 'limit') {
      limits.push(condition.text)
    } else if (!exceptions.length || mainRecs?.conditionalTags) {
      vehicleClasses.push(condition.text)
    }
  }

  const mainConditions: string[] = []
  for (const vehicleClass of vehicleClasses.length ? vehicleClasses : [undefined]) {
    for (const time of times.length ? timeAlternatives(times) : [[]]) {
      const conditions = [...(vehicleClass ? [vehicleClass] : []), ...limits, ...time]
      if (conditions.length) mainConditions.push(joinConditions(conditions))
    }
  }

  return { mainConditions, exceptions, ownTagTimes }
}
