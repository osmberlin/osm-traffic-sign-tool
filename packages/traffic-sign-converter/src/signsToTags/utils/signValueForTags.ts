import type { SignStateType } from '../../data-definitions/TrafficSignDataTypes.js'

/**
 * The value of a sign as OSM tags need it. Numbers use a decimal point: `262[7,5]` is `maxweight=7.5`.
 * The `traffic_sign` value itself keeps what the mapper wrote.
 */
export const signValueForTags = (sign: SignStateType) => {
  const value = String(sign.signValue ?? '').trim()
  if (!sign.recognized) return value

  const format = sign.valuePrompt?.format
  const isNumeric = format === 'integer' || format === 'float'
  return isNumeric ? value.replace(/^([+-]?\d+),(\d+)/, '$1.$2') : value
}

/**
 * Fills `$`. Drops a sign or unit of the value that the template brings itself:
 * `-$%` with `10%` or `-10` is `-10%`.
 */
export const fillValueTemplate = (template: string, value: string) => {
  let filled = value
  if (template.startsWith('-') || template.startsWith('+')) filled = filled.replace(/^[+-]\s*/, '')
  if (template.endsWith('%')) filled = filled.replace(/\s*%$/, '')
  return template.replace('$', () => filled)
}
