import type { GeometryType } from '../../data-definitions/geometryTypes.js'
import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'
import { getRecommendations } from './getRecommendations.js'
import {
  collectModifierConditions,
  joinConditions,
  timeAlternatives,
} from './modifierConditions.js'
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

/** `no` plus the exception `destination` is `destination`, a further `delivery` is `destination;delivery` */
const addException = (value: string, exception: string) => {
  if (value === 'no') return exception
  return uniqueArray([...value.split(';'), ...exception.split(';')]).join(';')
}

/** Access tags of a sign group, split into those that always apply and those with a condition. */
export const resolveAccessTags = (signs: SignStateType[], geometry: GeometryType) => {
  const accessTags = new Map<string, string>()
  const conditionalTags: { key: string; values: string[] }[] = []
  const { mainConditions, exceptions, ownTagTimes } = collectModifierConditions(signs, geometry)

  const mainSigns = signs.filter((sign) => sign.kind === 'traffic_sign')
  const mainRecs = mainSigns.flatMap((sign) => {
    return sign.recognized && sign.kind === 'traffic_sign'
      ? [getRecommendations(sign, geometry)]
      : []
  })
  const mainSignHasConditionalTags = mainRecs.some((recs) => recs?.conditionalTags !== undefined)

  // Keys of the main sign that no modifier sign has replaced. Only those are open for a `modifierValue`:
  // in `260,1026-32,1020-30` "Anlieger frei" is an exception of the ban, not of `bus=yes`.
  const mainSignKeys = new Set<string>()
  for (const { key, value } of mainRecs.flatMap((recs) => recs?.accessTags ?? [])) {
    mainSignKeys.add(key)
    accessTags.set(key, value)
  }
  const mainSignHasAccessTags = mainSignKeys.size > 0

  // "Anlieger frei" next to a way for pedestrians, cyclists or riders opens this way for others, so it becomes
  // `access=destination`. Next to a sign that bans nobody (`331.1,1026-36`) or that we do not know
  // (`256,1020-30`) it says nothing about general access.
  const canOpenGeneralAccess =
    !mainSignHasConditionalTags && mainSigns.every((sign) => isDesignatedPath(sign, geometry))

  for (const sign of signs) {
    if (!sign.recognized || sign.kind !== 'exception_modifier') continue

    const exception = exceptions.find((exception) => exception.sign === sign)
    if (exception && !exception.times.length) {
      for (const key of mainSignKeys) {
        accessTags.set(key, addException(accessTags.get(key) ?? 'no', exception.value))
      }
    }

    const { accessTags: ownAccessTags = [], uniqueTags = [] } =
      getRecommendations(sign, geometry) ?? {}
    const ownTimes = ownTagTimes.get(sign)
    if (ownTimes) {
      for (const tag of [...ownAccessTags, ...uniqueTags]) {
        if (!('value' in tag)) continue
        const values = timeAlternatives(ownTimes).map(
          (time) => `${tag.value} @ ${joinConditions(time)}`,
        )
        conditionalTags.push({ key: tag.key, values })
      }
      continue
    }

    for (const { key, value } of ownAccessTags) {
      mainSignKeys.delete(key)
      accessTags.set(key, value)
    }

    if (exception && !exception.times.length && canOpenGeneralAccess && accessTags.size === 0) {
      accessTags.set('access', exception.value)
    }
  }

  // The conditional tag replaces the plain one at this time, so it repeats the exceptions that always apply
  const timedExceptions = (key: string) => {
    return exceptions.flatMap(({ value, times }) => {
      const allValues = addException(accessTags.get(key) ?? 'no', value)
      return timeAlternatives(times).map((time) => `${allValues} @ ${joinConditions(time)}`)
    })
  }

  // The ban only applies under a condition, so the plain tag would be wrong
  const isConditionalBan = mainConditions.length > 0 && !mainSignHasConditionalTags
  for (const key of mainSignKeys) {
    const values = timedExceptions(key)
    if (isConditionalBan) {
      values.unshift(...mainConditions.map((condition) => `${accessTags.get(key)} @ ${condition}`))
      accessTags.delete(key)
    }
    if (values.length) conditionalTags.push({ key, values })
  }

  if (!mainSignHasAccessTags && canOpenGeneralAccess) {
    const values = timedExceptions('access')
    if (values.length) conditionalTags.push({ key: 'access', values })
  }

  return {
    accessTags: Array.from(accessTags, ([key, value]) => ({ key, value })),
    conditionalTags,
  }
}

export const collectAccessTags = (signs: SignStateType[], geometry: GeometryType) => {
  return resolveAccessTags(signs, geometry).accessTags
}
