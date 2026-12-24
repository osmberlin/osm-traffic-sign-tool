import { describe, expect, test } from 'vitest'
import { _conditions__time } from '../data-definitions/DE/data/conditions__time.js'
import {
  normalizeConditionalTimeRestriction,
  normalizePlateTimeRestriction,
} from './normalizeTimeRestriction.js'

describe('normalizeTimeRestriction', () => {
  describe('normalizePlateTimeRestriction()', () => {
    test('normalizes full-hour range to sign format', () => {
      expect(normalizePlateTimeRestriction('06:00-18:00')).toBe('6-18')
      expect(normalizePlateTimeRestriction('16-18')).toBe('16-18')
    })

    test('keeps minute precision without leading-zero hours', () => {
      expect(normalizePlateTimeRestriction('06:30-18:15')).toBe('6:30-18:15')
    })

    test('simplifies multiple ranges and weekday prefixes from clean opening_hours output', () => {
      expect(normalizePlateTimeRestriction('Mo-Sa 08:00-11:00,16:00-18:00')).toBe(
        'Mo-Sa 8-11,16-18',
      )
      expect(normalizePlateTimeRestriction('Mo-Sa 08:30-11:30,16:00-18:00')).toBe(
        'Mo-Sa 8:30-11:30,16-18',
      )
    })

    test('keeps text that is more than weekdays and times', () => {
      expect(normalizePlateTimeRestriction('Su foo-22:00')).toBe('Su foo-22:00')
      expect(normalizePlateTimeRestriction('Apr 1-Sep 30')).toBe('Apr 1-Sep 30')
    })

    test('keeps midnight readable', () => {
      expect(normalizePlateTimeRestriction('00:00-05:00')).toBe('0-5')
    })

    test('reads back its own output with minutes on one side', () => {
      const plate = normalizePlateTimeRestriction('06:00-18:15')
      expect(plate).toBe('6-18:15')
      expect(normalizePlateTimeRestriction(plate)).toBe(plate)
    })
  })

  describe('normalizeConditionalTimeRestriction()', () => {
    test('normalizes full-hour range to HH:MM-HH:MM', () => {
      expect(normalizeConditionalTimeRestriction('6-21')).toBe('06:00-21:00')
      expect(normalizeConditionalTimeRestriction('22-6')).toBe('22:00-06:00')
    })

    test('normalizes minute precision with leading-zero hours', () => {
      expect(normalizeConditionalTimeRestriction('6:30-18:15')).toBe('06:30-18:15')
    })

    test('normalizes several ranges and weekdays', () => {
      expect(normalizeConditionalTimeRestriction('Mo-Sa 8:00-11:00,16:00-18:00')).toBe(
        'Mo-Sa 08:00-11:00,16:00-18:00',
      )
      expect(normalizeConditionalTimeRestriction('PH off;Mo-Sa 8:30-11:30,16:00-18:00')).toBe(
        'PH off;Mo-Sa 08:30-11:30,16:00-18:00',
      )
    })

    test('keeps text that is more than weekdays and times', () => {
      expect(normalizeConditionalTimeRestriction('14-19 h an Feiertagen')).toBe(
        '14-19 h an Feiertagen',
      )
      expect(normalizeConditionalTimeRestriction('Su foo-22:00')).toBe('Su foo-22:00')
    })

    test.each([
      ['6-18:15', '06:00-18:15'],
      ['8:30-9', '08:30-09:00'],
      ['Mo-Sa 8:30-9,16-18:30', 'Mo-Sa 08:30-09:00,16:00-18:30'],
      ['Su 6-22:00', 'Su 06:00-22:00'],
      ['Su,PH 6-18 h', 'Su,PH 06:00-18:00'],
      ['mo-fr 8.30 – 18 Uhr', 'Mo-Fr 08:30-18:00'],
      ['6 - 9 , 15-18', '06:00-09:00,15:00-18:00'],
    ])('expands a range with minutes on one side: %s', (input, output) => {
      expect(normalizeConditionalTimeRestriction(input)).toBe(output)
    })
  })

  describe('catalogue defaults stay parseable after normalization', () => {
    const defaults = _conditions__time
      .filter((sign) => sign.valuePrompt && typeof sign.signValue === 'string')
      .map((sign) => ({
        signId: sign.signId,
        format: sign.valuePrompt!.format,
        value: String(sign.signValue),
      }))

    test.each(defaults)(
      'normalizes default $signId ($format): "$value"',
      ({ format, value, signId }) => {
        const conditional = normalizeConditionalTimeRestriction(value)
        expect(conditional.length).toBeGreaterThan(0)

        if (format === 'time_restriction') {
          const plate = normalizePlateTimeRestriction(value)
          expect(plate.length).toBeGreaterThan(0)
          expect(plate).not.toContain(':00')
          for (const paddedHour of [
            '01:',
            '02:',
            '03:',
            '04:',
            '05:',
            '06:',
            '07:',
            '08:',
            '09:',
          ]) {
            expect(plate, `unexpected padded hour in ${signId}`).not.toContain(paddedHour)
          }
        }
      },
    )
  })

  describe('catalogue defaults keep conditional output stable', () => {
    const defaults = _conditions__time
      .filter((sign) => sign.valuePrompt && typeof sign.signValue === 'string')
      .map((sign) => ({
        signId: sign.signId,
        value: String(sign.signValue),
      }))

    test.each(defaults)('only pads the hours of the default for $signId', ({ value }) => {
      const padded = value.replace(/(?<!\d)\d:\d\d/g, '0$&')
      expect(normalizeConditionalTimeRestriction(value)).toBe(padded)
    })

    test.each(defaults)('is idempotent for conditional normalization on $signId', ({ value }) => {
      const once = normalizeConditionalTimeRestriction(value)
      const twice = normalizeConditionalTimeRestriction(once)
      expect(twice).toBe(once)
    })
  })

  describe('always-replace simplifier details', () => {
    test('removes all :00 parts and all 01:..09: hour prefixes', () => {
      expect(normalizePlateTimeRestriction('01:00-09:00')).toBe('1-9')
      expect(normalizePlateTimeRestriction('08:30-09:00')).toBe('8:30-9')
    })
  })
})
