import { trafficSignDataAT } from './AT/trafficSignDataAT.js'
import { trafficSignDataAU } from './AU/trafficSignDataAU.js'
import { trafficSignDataBE } from './BE/trafficSignDataBE.js'
import { trafficSignDataBR } from './BR/trafficSignDataBR.js'
import { trafficSignDataCA } from './CA/trafficSignDataCA.js'
import type { CountryPrefixType } from './countries.js'
import { trafficSignDataDE } from './DE/trafficSignDataDE.js'
import { trafficSignDataFR } from './FR/trafficSignDataFR.js'
import { trafficSignDataIT } from './IT/trafficSignDataIT.js'
import { trafficSignDataPL } from './PL/trafficSignDataPL.js'
import type { SignType } from './TrafficSignDataTypes.js'

export { countries } from './countries.js'
export type { CountryPrefixType } from './countries.js'

// Data Definitions per Country
export const countryDefinitions = {
  DE: trafficSignDataDE,
  BE: trafficSignDataBE,
  AT: trafficSignDataAT,
  CA: trafficSignDataCA,
  PL: trafficSignDataPL,
  FR: trafficSignDataFR,
  AU: trafficSignDataAU,
  BR: trafficSignDataBR,
  IT: trafficSignDataIT,
} as const satisfies Record<CountryPrefixType, SignType[]>

export const countryDefinitionMap = new Map<CountryPrefixType, SignType[]>(
  Object.entries(countryDefinitions) as [CountryPrefixType, SignType[]][],
)
