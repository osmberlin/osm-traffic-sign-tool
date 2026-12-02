/**
 * Entry `@osm-traffic-signs/converter/validate`: parse, format and validate `traffic_sign` values
 * over a catalogue you pass in. Imports no catalogue, so a client only loads the countries it needs
 * (`@osm-traffic-signs/converter/data/DE`).
 */
export { signsToTrafficSignTagValue } from './signsToTrafficSignTag/signsToTrafficSignTagValue.js'
export { trafficSignTagToSignsWithCatalogue } from './trafficSignTagToSigns/trafficSignTagToSignsWithCatalogue.js'
export {
  trafficSignValueFindingCodes,
  trafficSignValueFindingLevelByCode,
  trafficSignValueFindingLevels,
  validateTrafficSignValueWithCatalogue,
} from './validateTrafficSignValue/validateTrafficSignValueWithCatalogue.js'
export type {
  TrafficSignValueFinding,
  TrafficSignValueFindingCode,
  TrafficSignValueFindingLevel,
  TrafficSignValuePart,
  TrafficSignValueValidation,
  ValidateTrafficSignValueOptions,
} from './validateTrafficSignValue/validateTrafficSignValueWithCatalogue.js'
export type { CountryPrefixType } from './data-definitions/countryDefinitions.js'
export type { SignStateType, SignType } from './data-definitions/TrafficSignDataTypes.js'
