import type { CountryPrefixType } from '../data-definitions/countryDefinitions.js'
import type { SignStateType, SignType } from '../data-definitions/TrafficSignDataTypes.js'
import { buildRedirectMap } from './buildRedirectMap.js'
import { transformToSignState } from './transformToSignState.js'

type CatalogueLookup = {
  signsMap: Map<string, SignStateType>
  /** Lowercase `from` → `to`, sign-specific and general redirects */
  redirects: Map<string, string>
  dashValueSignIds: Set<string>
}

// Cache per catalogue (and country, which names the SVGs) to avoid rebuilding on every call
const lookupCache = new WeakMap<readonly SignType[], Map<CountryPrefixType, CatalogueLookup>>()

/** The signs in it are shared between calls, copy them before returning them to a caller. */
export const getCatalogueLookup = (
  countryPrefix: CountryPrefixType,
  catalogue: readonly SignType[],
) => {
  let byCountry = lookupCache.get(catalogue)
  if (!byCountry) {
    byCountry = new Map()
    lookupCache.set(catalogue, byCountry)
  }
  let lookup = byCountry.get(countryPrefix)
  if (!lookup) {
    const signsMap = new Map<string, SignStateType>()
    for (const sign of catalogue) {
      signsMap.set(sign.osmValuePart, transformToSignState(countryPrefix, sign))
    }
    const redirects = new Map<string, string>()
    for (const [from, to] of buildRedirectMap([...catalogue])) {
      redirects.set(from.toLowerCase(), to)
    }
    const dashValueSignIds = new Set(
      catalogue.filter((sign) => sign.redirectDashValues).map((sign) => sign.signId),
    )
    lookup = { signsMap, redirects, dashValueSignIds }
    byCountry.set(countryPrefix, lookup)
  }
  return lookup
}
