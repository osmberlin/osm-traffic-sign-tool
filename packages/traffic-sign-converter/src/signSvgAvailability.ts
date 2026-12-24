import type { CountryPrefixType } from './data-definitions/countryDefinitions.js'
import {
  SvgDimensionsAT,
  SvgDimensionsAU,
  SvgDimensionsBE,
  SvgDimensionsBR,
  SvgDimensionsCA,
  SvgDimensionsDE,
  SvgDimensionsFR,
  SvgDimensionsIT,
  SvgDimensionsPL,
} from './data-svgs/index.js'
import { isSignImageMissing } from './signImage.js'
import { svgNameOfSign, type SignWithImage } from './utils/svgNameOfSign.js'
import { svgNameOfString } from './utils/svgNameOfString.js'

// The dimensions have the same keys as the loaders, but do not pull one chunk per SVG into a bundle
const svgDimensionMaps = {
  AT: SvgDimensionsAT,
  AU: SvgDimensionsAU,
  BE: SvgDimensionsBE,
  BR: SvgDimensionsBR,
  CA: SvgDimensionsCA,
  DE: SvgDimensionsDE,
  FR: SvgDimensionsFR,
  IT: SvgDimensionsIT,
  PL: SvgDimensionsPL,
} satisfies Record<CountryPrefixType, Record<string, unknown>>

/** Wiki SVG file is known absent (`image: 'missing'` in catalogue). */
export const isSignSvgMissing = (sign: SignWithImage): boolean =>
  'image' in sign && isSignImageMissing(sign.image)

const hasSvg = (countryPrefix: CountryPrefixType, svgName: string | undefined) => {
  return svgName !== undefined && Object.hasOwn(svgDimensionMaps[countryPrefix], svgName)
}

/**
 * A string is resolved like the `svgName` of `trafficSignTagToSigns()`, so `hasBundledSvg('DE',
 * '274.1[20]')` matches `hasBundledSvg('DE', sign)` for the parsed sign. Unrecognized values have
 * no SVG.
 */
export const hasBundledSvg = (
  countryPrefix: CountryPrefixType,
  signOrOsmValuePart: SignWithImage | string,
): boolean => {
  const svgName =
    typeof signOrOsmValuePart === 'string'
      ? svgNameOfString(countryPrefix, signOrOsmValuePart)
      : svgNameOfSign(countryPrefix, signOrOsmValuePart)
  return hasSvg(countryPrefix, svgName)
}

/**
 * No bundled SVG in the tool (missing file), regardless of wiki flag.
 * Does not use `hasBundledSvg()`, which brings the catalogues of all countries to parse strings.
 */
export const isSignSvgUnavailable = (
  countryPrefix: CountryPrefixType,
  sign: SignWithImage,
): boolean => isSignSvgMissing(sign) || !hasSvg(countryPrefix, svgNameOfSign(countryPrefix, sign))
