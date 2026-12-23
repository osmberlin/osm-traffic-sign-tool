import type { CountryPrefixType } from '../../data-definitions/countryDefinitions.js'

/**
 * Removes the prefix at the start of one part, in any case and also when it is repeated (`DE:DE:274.1`).
 * The rest is not touched: `437[Straße am Ende: 5]` holds a `de:` that is no prefix.
 *
 * @param `input` – For example "DE:123", "DE:123[4.4]", "123-45"
 * @param `countryPrefix` – For example "DE", see `countryPrefixes`
 */
export const removeCountryPrefix = (input: string, countryPrefix: CountryPrefixType) => {
  return input.replace(new RegExp(`^\\s*(?:${countryPrefix}:\\s*)+`, 'i'), '')
}

/**
 * @param `input` – For example `["DE:111","1212-12","DE:222"]`
 * @param `countryPrefix` – For example "DE", see `countryPrefixes`
 */
export const removeCountryPrefixes = (input: string[], countryPrefix: CountryPrefixType) => {
  return input.map((i) => removeCountryPrefix(i, countryPrefix))
}
