import type { CountryPrefixType } from '../data-definitions/countryDefinitions.js'
import { countryDefinitions } from '../data-definitions/countryDefinitions.js'
import { trafficSignTagToSignsWithCatalogue } from './trafficSignTagToSignsWithCatalogue.js'

export const trafficSignTagToSigns = (
  input: string,
  countryPrefix: CountryPrefixType | undefined,
) => {
  if (!countryPrefix) return []
  return trafficSignTagToSignsWithCatalogue(input, countryPrefix, countryDefinitions[countryPrefix])
}
