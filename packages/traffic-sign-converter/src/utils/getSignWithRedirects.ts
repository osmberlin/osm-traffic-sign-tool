import type { CountryPrefixType } from '../data-definitions/countryDefinitions.js'
import { countryDefinitions } from '../data-definitions/countryDefinitions.js'
import { getCatalogueLookup } from './getCatalogueLookup.js'

/**
 * Finds a sign by its canonical identifier or any redirect identifier.
 * Checks both sign-specific redirects and general redirects.
 * @param osmValuePart The sign identifier to look up (canonical or redirect)
 * @param countryPrefix The country prefix (e.g., 'DE')
 * @returns The sign if found, undefined otherwise
 */
export const getSignWithRedirects = (
  osmValuePart: string,
  countryPrefix: CountryPrefixType | undefined,
) => {
  if (!countryPrefix) return undefined

  const { signsMap, redirects } = getCatalogueLookup(
    countryPrefix,
    countryDefinitions[countryPrefix],
  )
  const redirectedValue = redirects.get(osmValuePart.toLowerCase())
  const sign =
    signsMap.get(osmValuePart) ?? (redirectedValue ? signsMap.get(redirectedValue) : undefined)

  return sign && { ...sign }
}
