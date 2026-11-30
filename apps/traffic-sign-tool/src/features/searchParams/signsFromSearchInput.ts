import {
  type CountryPrefixType,
  type SignStateType,
  trafficSignTagToSigns,
} from '@osm-traffic-signs/converter'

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

/** Appends `signs` to `prevSigns`, skipping signs that are already selected. */
export const appendSigns = (prevSigns: SignStateType[], signs: SignStateType[]) => {
  const selected = new Set(prevSigns.map((sign) => sign.osmValuePart))
  const added = signs.filter((sign) => {
    if (selected.has(sign.osmValuePart)) return false
    selected.add(sign.osmValuePart)
    return true
  })
  return [...prevSigns, ...added]
}
