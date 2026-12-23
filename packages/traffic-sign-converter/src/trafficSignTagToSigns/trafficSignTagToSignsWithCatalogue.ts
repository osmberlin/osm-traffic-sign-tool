import type { CountryPrefixType } from '../data-definitions/countryDefinitions.js'
import { namedTrafficSignValues } from '../data-definitions/namedTrafficSignValues.js'
import type { SignStateType, SignType } from '../data-definitions/TrafficSignDataTypes.js'
import { buildRedirectMap } from '../utils/buildRedirectMap.js'
import { combineSignIdSignValue } from '../utils/combineSignIdSignValue.js'
import { createSvgImportname } from '../utils/createSvgImportname.js'
import { getSignBySignIdAndCheckValue } from '../utils/getSignBySignIdAndCheckValue.js'
import { transformToSignState } from '../utils/transformToSignState.js'
import { removeCountryPrefix } from './utils/removeCountryPrefix.js'
import { removeKeys } from './utils/removeKeys.js'
import {
  splitIntoSignValuePartsWithSeparator,
  type SignValuePart,
} from './utils/splitIntoSignValueParts.js'
import { splitSignIdSignValue } from './utils/splitSignIdSignValue.js'

type CatalogueLookup = {
  signsMap: Map<string, SignStateType>
  /** Lowercase `from` → `to`, sign-specific and general redirects */
  redirects: Map<string, string>
  dashValueSignIds: Set<string>
}

// Cache per catalogue (and country, which names the SVGs) to avoid rebuilding on every call
const lookupCache = new WeakMap<readonly SignType[], Map<CountryPrefixType, CatalogueLookup>>()

const getCatalogueLookup = (countryPrefix: CountryPrefixType, catalogue: readonly SignType[]) => {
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

/** `262-7.5` → `262[7.5]` for signs with `redirectDashValues` */
const dashValueRedirect = (dashValueSignIds: Set<string>, osmValuePart: string) => {
  const match = /^(.+)-(\d+(?:\.\d+)?)$/.exec(osmValuePart)
  if (!match?.[1] || !dashValueSignIds.has(match[1])) return undefined
  return `${match[1]}[${match[2]}]`
}

/**
 * `trafficSignTagToSigns` over a catalogue you pass in, for example `trafficSignData` of
 * `@osm-traffic-signs/converter/data/DE`. Imports no catalogue itself.
 * The catalogue array is cached by identity, so pass the same array every time.
 */
export const trafficSignTagToSignsWithCatalogue = (
  input: string,
  countryPrefix: CountryPrefixType,
  catalogue: readonly SignType[],
) => {
  const { signsMap, redirects, dashValueSignIds } = getCatalogueLookup(countryPrefix, catalogue)

  // PART 1: Cleanup
  const workingValueParts = splitIntoSignValuePartsWithSeparator(removeKeys(input))
    .map(({ value, separator }) => ({
      value: removeCountryPrefix(value, countryPrefix),
      separator,
    }))
    .filter(({ value }) => Boolean(value))

  // PART 2: Normalize values
  // We rename our osmValueParts based on redirects (sign-specific + general)
  // We also store the fact that we renamed something in our data, so we can show it in the UI

  // Each part keeps the sign it was redirected to. `signsMap` and its signs are never changed:
  // the same sign can appear several times with different custom values.
  type WorkingPart = {
    osmValuePart: string
    separator: SignValuePart['separator']
    sign?: SignStateType
    alternativeKey?: string
  }
  const workingParts = workingValueParts.map(({ value: osmValuePart, separator }): WorkingPart => {
    const alternativeValuePart =
      redirects.get(osmValuePart.toLowerCase()) ??
      (signsMap.has(osmValuePart) ? undefined : dashValueRedirect(dashValueSignIds, osmValuePart))
    if (alternativeValuePart) {
      // Lookup the sign (two ways)
      // Plan A: Direct lookup (most precise)
      let data = signsMap.get(alternativeValuePart)
      // Plan B: Lookup by signId
      if (!data) {
        const { signId, signValue } = splitSignIdSignValue(alternativeValuePart)
        data = getSignBySignIdAndCheckValue(signsMap, signId, signValue)
      }

      if (data) {
        return {
          osmValuePart: alternativeValuePart,
          separator,
          sign: data,
          alternativeKey: osmValuePart,
        }
      }

      // Special case:
      // If `alternativeValuePart` is a `namedTrafficSignValues`, then overwrite
      if (namedTrafficSignValues.includes(alternativeValuePart)) {
        return { osmValuePart: alternativeValuePart, separator }
      }
    }
    return { osmValuePart, separator }
  })

  // PART 3: Return the signs
  // - Preserve order of signs from URL
  // - Apply custom values and redirects per part, on a copy of the sign
  // - Replace unrecognized signs
  const signs: SignStateType[] = workingParts.map(
    ({ osmValuePart, separator, sign: redirectedSign, alternativeKey }, index) => {
      // The lookup has to happen just based on `signId` so custom values don't prevent the match
      const { signId, signValue } = splitSignIdSignValue(osmValuePart)
      const directMatch = signsMap.get(osmValuePart)
      const sign =
        redirectedSign ??
        (directMatch?.signId != null
          ? directMatch
          : getSignBySignIdAndCheckValue(signsMap, signId, signValue))
      if (sign?.signId) {
        return {
          // @ts-expect-error we use the re-assign to either add missing `svgName`s or they get overwritten by more precise ones below
          svgName: createSvgImportname(countryPrefix, osmValuePart),
          ...sign,
          ...(signValue
            ? {
                // The SVG belongs to the sign definition, not to the custom value
                svgName: createSvgImportname(countryPrefix, sign.osmValuePart),
                osmValuePart: combineSignIdSignValue(signId, signValue),
                signValue,
              }
            : {}),
          ...(alternativeKey ? { matchdByAlternativeKey: alternativeKey } : {}),
          recognized: true,
          recodgnizedSign: true,
        }
      }

      const unkownSign: SignStateType = {
        recognized: false,
        recodgnizedSign: false,
        osmValuePart: osmValuePart,
        signValue: osmValuePart,
        signId: null,
        descriptiveName: osmValuePart,
        // The separator is all we know about an unknown sign: `,` adds a modifier sign (we pick `exception_modifier`), `;` and the start of the value begin a new main sign.
        kind: index > 0 && separator === ',' ? 'exception_modifier' : 'traffic_sign',
        svgName: null,
      }
      return unkownSign
    },
  )

  return signs satisfies SignStateType[]
}
