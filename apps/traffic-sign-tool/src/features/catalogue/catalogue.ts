import {
  type CountryPrefixType,
  type SignType,
  trafficSignTagToSignsWithCatalogue,
} from '@osm-traffic-signs/converter'

const importCatalogue: Record<CountryPrefixType, () => Promise<{ trafficSignData: SignType[] }>> = {
  DE: () => import('@osm-traffic-signs/converter/data/DE'),
  BE: () => import('@osm-traffic-signs/converter/data/BE'),
  AT: () => import('@osm-traffic-signs/converter/data/AT'),
  CA: () => import('@osm-traffic-signs/converter/data/CA'),
  PL: () => import('@osm-traffic-signs/converter/data/PL'),
  FR: () => import('@osm-traffic-signs/converter/data/FR'),
  AU: () => import('@osm-traffic-signs/converter/data/AU'),
  BR: () => import('@osm-traffic-signs/converter/data/BR'),
  IT: () => import('@osm-traffic-signs/converter/data/IT'),
}

const catalogues = new Map<CountryPrefixType, SignType[]>()

/** The route `/$lang` awaits this, so everything below it can use the catalogue synchronously. */
export const loadCatalogue = async (countryPrefix: CountryPrefixType) => {
  const { trafficSignData } = await importCatalogue[countryPrefix]()
  catalogues.set(countryPrefix, trafficSignData)
}

export const getCatalogue = (countryPrefix: CountryPrefixType) => {
  const catalogue = catalogues.get(countryPrefix)
  if (!catalogue) throw new Error(`The catalogue of ${countryPrefix} is not loaded`)
  return catalogue
}

/**
 * Use this one in the app. `trafficSignTagToSigns` of the converter brings the catalogues of all
 * countries into the bundle.
 */
export const trafficSignTagToSigns = (
  input: string,
  countryPrefix: CountryPrefixType | undefined,
) => {
  if (!countryPrefix) return []
  return trafficSignTagToSignsWithCatalogue(input, countryPrefix, getCatalogue(countryPrefix))
}
