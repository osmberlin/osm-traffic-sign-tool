import opening_hours from 'opening_hours'

/**
 * `6-18:15` → `6:00-18:15`. The plate format drops `:00`, but opening_hours reads no range with minutes
 * on one side only.
 */
const expandMixedTimeRanges = (value: string) => {
  return value
    .replace(/(?<![\d:.])(\d{1,2})(\s*-\s*\d{1,2}:\d{2})(?!\d)/g, '$1:00$2')
    .replace(/(?<!\d)(\d{1,2}:\d{2}\s*-\s*\d{1,2})(?![\d:.])/g, '$1:00')
}

const cleanWithOpeningHours = (value: string) => {
  const trimmed = expandMixedTimeRanges(value.trim())
  if (!trimmed) return null

  try {
    return new opening_hours(trimmed, undefined, 0).prettifyValue()
  } catch {
    return null
  }
}

const simplifyForTrafficSignValue = (value: string) => {
  return value
    .replaceAll('01:', '1:')
    .replaceAll('02:', '2:')
    .replaceAll('03:', '3:')
    .replaceAll('04:', '4:')
    .replaceAll('05:', '5:')
    .replaceAll('06:', '6:')
    .replaceAll('07:', '7:')
    .replaceAll('08:', '8:')
    .replaceAll('09:', '9:')
    .replaceAll(':00', '')
}

export const normalizePlateTimeRestriction = (value: string) => {
  const cleaned = cleanWithOpeningHours(value)
  if (!cleaned) return value.trim()
  return simplifyForTrafficSignValue(cleaned)
}

export const normalizeConditionalTimeRestriction = (value: string) => {
  return cleanWithOpeningHours(value) ?? value.trim()
}
