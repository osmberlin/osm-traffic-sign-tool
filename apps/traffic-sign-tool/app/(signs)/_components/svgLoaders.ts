import type { CountryPrefixType } from '@osm-traffic-signs/converter'

/** URL of each SVG of a country, keyed by `svgName` */
type CountrySvgs = Record<string, string>

const countrySvgImports: Record<CountryPrefixType, () => Promise<CountrySvgs>> = {
  DE: () => import('@osm-traffic-signs/converter/data-svgs/DE'),
  BE: () => import('@osm-traffic-signs/converter/data-svgs/BE'),
  AT: () => import('@osm-traffic-signs/converter/data-svgs/AT'),
  CA: () => import('@osm-traffic-signs/converter/data-svgs/CA'),
  PL: () => import('@osm-traffic-signs/converter/data-svgs/PL'),
  FR: () => import('@osm-traffic-signs/converter/data-svgs/FR'),
  AU: () => import('@osm-traffic-signs/converter/data-svgs/AU'),
  BR: () => import('@osm-traffic-signs/converter/data-svgs/BR'),
  IT: () => import('@osm-traffic-signs/converter/data-svgs/IT'),
}

const countrySvgPromises = new Map<CountryPrefixType, Promise<CountrySvgs>>()
const loadedCountrySvgs = new Map<CountryPrefixType, CountrySvgs>()

const loadCountrySvgs = (countryPrefix: CountryPrefixType) => {
  const activeLoad = countrySvgPromises.get(countryPrefix)
  if (activeLoad) return activeLoad

  const loadPromise = countrySvgImports[countryPrefix]().then(
    (svgs) => {
      loadedCountrySvgs.set(countryPrefix, svgs)
      return svgs
    },
    (error: unknown) => {
      // Retry on the next call instead of keeping the failure until reload
      countrySvgPromises.delete(countryPrefix)
      throw error
    },
  )

  countrySvgPromises.set(countryPrefix, loadPromise)
  return loadPromise
}

export const loadSvgForSign = async (
  countryPrefix: CountryPrefixType,
  svgName: string,
): Promise<string | undefined> => {
  const svgs = await loadCountrySvgs(countryPrefix)
  return svgs[svgName]
}

export const getCachedSvg = (countryPrefix: CountryPrefixType, svgName: string) =>
  loadedCountrySvgs.get(countryPrefix)?.[svgName]
