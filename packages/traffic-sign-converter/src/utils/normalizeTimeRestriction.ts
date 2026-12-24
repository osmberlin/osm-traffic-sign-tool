/** Only weekdays, holidays and times: `Mo-Fr 6-18:15 h`. Months, comments and typos stay as typed. */
const timeRestrictionRegex =
  /^(?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH|off|h|Uhr)(?![a-z])|[\d\s:.,;–-])+$/i

const timeRangeRegex =
  /(?<![\d:.])(\d{1,2})(?:[:.](\d{2}))?\s*[-–]\s*(\d{1,2})(?:[:.](\d{2}))?(?![\d:.])(?:\s*(?:h|Uhr)\b)?/gi

/**
 * Does without the `opening_hours` library, which is larger than all catalogues together. The app only
 * loads it to check what somebody types.
 */
const normalizeTimeRestriction = (
  value: string,
  formatTime: (hour: string, minute: string) => string,
) => {
  const trimmed = value.trim()
  if (!timeRestrictionRegex.test(trimmed)) return trimmed

  return trimmed
    .replace(
      timeRangeRegex,
      (_, fromHour, fromMinute = '00', toHour, toMinute = '00') =>
        `${formatTime(fromHour, fromMinute)}-${formatTime(toHour, toMinute)}`,
    )
    .replace(/\s*,\s*(?=\d)/g, ',')
    .replace(/\b(?:mo|tu|we|th|fr|sa|su)\b/g, (day) => day.charAt(0).toUpperCase() + day.slice(1))
}

/** `06:00-18:15` → `6-18:15`, as printed on the sign */
export const normalizePlateTimeRestriction = (value: string) => {
  return normalizeTimeRestriction(value, (hour, minute) => {
    return minute === '00' ? String(Number(hour)) : `${Number(hour)}:${minute}`
  })
}

/** `6-18:15` → `06:00-18:15` */
export const normalizeConditionalTimeRestriction = (value: string) => {
  return normalizeTimeRestriction(value, (hour, minute) => `${hour.padStart(2, '0')}:${minute}`)
}
