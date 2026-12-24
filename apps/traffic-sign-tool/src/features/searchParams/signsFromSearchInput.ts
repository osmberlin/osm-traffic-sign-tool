import { trafficSignTagToSigns } from '@app/src/features/catalogue/catalogue'
import { type CountryPrefixType, type SignStateType } from '@osm-traffic-signs/converter'

/**
 * Reads search input as a `traffic_sign` value, like `DE:250,1020-30` or `traffic_sign=DE:250;DE:1022-10`.
 * Returns the signs only when every part is a sign we know, so normal search words stay a search.
 */
export const signsFromSearchInput = (
  input: string,
  countryPrefix: CountryPrefixType | undefined,
): SignStateType[] | null => {
  const trimmed = input.trim()
  if (!trimmed) return null

  const signs = trafficSignTagToSigns(trimmed, countryPrefix)
  if (signs.length === 0) return null
  if (!signs.every((sign) => sign.recognized)) return null

  return signs
}

/** A group is a traffic sign with its modifiers, like `DE:240,1022-10`. */
const toSignGroups = (signs: SignStateType[]) => {
  const groups: SignStateType[][] = []
  for (const sign of signs) {
    const group = groups.at(-1)
    if (!group || sign.kind === 'traffic_sign') groups.push([sign])
    else group.push(sign)
  }
  return groups
}

const getGroupHead = (group: SignStateType[]) =>
  group[0]?.kind === 'traffic_sign' ? group[0].osmValuePart : undefined

/**
 * Appends `signs` to `prevSigns`. With nothing selected, they are taken unchanged.
 * Otherwise a sign is skipped only when its group already has it: a modifier can belong to several signs.
 */
export const appendSigns = (prevSigns: SignStateType[], signs: SignStateType[]) => {
  if (prevSigns.length === 0) return signs

  const groups = toSignGroups(prevSigns)
  for (const added of toSignGroups(signs)) {
    const head = getGroupHead(added)
    // Modifiers without a sign belong to the last selected group
    let target = head ? groups.find((group) => getGroupHead(group) === head) : groups.at(-1)
    if (!target) {
      target = []
      groups.push(target)
    }
    for (const sign of added) {
      if (!target.some((existing) => existing.osmValuePart === sign.osmValuePart)) {
        target.push(sign)
      }
    }
  }
  return groups.flat()
}
