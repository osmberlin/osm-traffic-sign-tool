import type { CountryPrefixType } from '../data-definitions/countryDefinitions.js'
import { countryDefinitions } from '../data-definitions/countryDefinitions.js'
import { validateTrafficSignValueWithCatalogue } from './validateTrafficSignValueWithCatalogue.js'

/**
 * Check a raw `traffic_sign` value and suggest fixes.
 *
 * `suggestion` only applies `safe` findings: it never drops a sign part and never changes which sign is meant.
 * `confirmSuggestion` also applies the `confirm` findings. See `trafficSignValueFindingLevelByCode`.
 * To avoid loading every catalogue, use `validateTrafficSignValueWithCatalogue` from `@osm-traffic-signs/converter/validate`.
 *
 * @example validateTrafficSignValue('DE:239;DE:1022-10', 'DE').suggestion // 'DE:239,1022-10'
 */
export const validateTrafficSignValue = (value: string, countryPrefix: CountryPrefixType) =>
  validateTrafficSignValueWithCatalogue(value, {
    countryPrefix,
    catalogue: countryDefinitions[countryPrefix],
  })
