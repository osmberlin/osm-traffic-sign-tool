import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'
import { countryDefinitions } from '../data-definitions/countryDefinitions.js'
import { signsToTrafficSignTagValue } from '../signsToTrafficSignTag/signsToTrafficSignTagValue.js'
import { trafficSignTagToSigns } from '../trafficSignTagToSigns/trafficSignTagToSigns.js'
import safeSuggestionCases from './safeSuggestionCases.json' with { type: 'json' }
import { validateTrafficSignValue } from './validateTrafficSignValue.js'
import {
  trafficSignValueFindingCodes,
  trafficSignValueFindingLevelByCode,
  validateTrafficSignValueWithCatalogue,
  type TrafficSignValueFindingCode,
} from './validateTrafficSignValueWithCatalogue.js'

const validate = (value: string) => validateTrafficSignValue(value, 'DE')
const codes = (value: string) => validate(value).findings.map((f) => f.code)
const cases = safeSuggestionCases.cases as [string, string | null][]

describe('validateTrafficSignValue()', () => {
  describe('safe suggestion (shared cases with TILDA)', () => {
    test.each(cases)('%j → %j', (input, expected) => {
      expect(validate(input).suggestion).toBe(expected ?? undefined)
    })
  })

  test('a valid value has no findings', () => {
    expect(validate('DE:239,1022-10;274-30')).toMatchObject({
      value: 'DE:239,1022-10;274-30',
      findings: [],
    })
    expect(validate('DE:239,1022-10;274-30')).not.toHaveProperty('suggestion')
  })

  test('empty input', () => {
    expect(validate('')).toEqual({ value: '', parts: [], findings: [] })
    expect(codes(' ; ')).toEqual(['empty_value'])
    expect(validate(';').suggestion).toBeUndefined()
  })

  test.each<[string, TrafficSignValueFindingCode[]]>([
    ['traffic_sign=DE:237', ['key_included']],
    ['traffic_sign:forward=DE:237', ['key_included']],
    ['DE:237, 1022-10', ['whitespace']],
    ['DE:244.1;,1020-30', ['empty_part']],
    [';DE:237;', ['empty_part', 'empty_part']],
    ['de:237', ['prefix_case']],
    ['DE.237', ['prefix_malformed']],
    ['DE: 237', ['prefix_malformed']],
    ['D:237', ['prefix_malformed']],
    ['DE237', ['prefix_malformed']],
    ['237', ['prefix_missing']],
    ['city_limit;310', ['prefix_missing']],
    ['DE:239;DE:240', ['prefix_repeated']],
    ['237;DE:240', ['prefix_misplaced']],
    ['DE:239;1022-10', ['supplementary_separator']],
    ['no', ['named_value']],
    ['DE:274[30]', ['alternative_value']],
    ['DE:237,"Kfz frei"', ['alternative_value']],
    ['DE:262-7.5', ['alternative_value']],
    ['DE:1040-30[06:00-18:00]', ['value_format', 'supplementary_without_main_sign']],
    ['DE:237,240', ['main_sign_separator']],
    ['none;DE:237', ['none_with_signs']],
    ['DE:237;none', ['none_with_signs']],
    ['none;city_limit', []],
    ['AT:a', ['foreign_prefix']],
    ['DE:274[30;240', ['unbalanced_syntax']],
    ['DE:274]', ['unbalanced_syntax']],
    ['DE:"Kfz frei', ['unbalanced_syntax']],
    ['DE:', ['empty_value']],
    ['DE:237;DE:', ['empty_part']],
    ['DE:237;traffic_sign=DE:240', ['unknown_sign']],
    ['30', ['unknown_sign']],
    ['Radweg;DE:240', ['unknown_sign']],
    ['"foo";1022-10', ['supplementary_without_main_sign']],
    ['DE:101,1004-30', []],
    ['DE:9999', ['unknown_sign']],
    ['DE:Radweg', ['unknown_sign']],
    ['Radweg', ['unknown_sign']],
    ['DE:239,"Lieferverkehr frei"', []],
    ['city_limit;DE:310', []],
    ['DE:237;237', ['duplicate_sign']],
    ['DE:437[A];437[B]', []],
    ['DE:274[30];274-30', ['alternative_value', 'duplicate_sign']],
    ['DE:1000-30', ['supplementary_without_main_sign']],
    ['DE:1020-30;237', ['supplementary_without_main_sign']],
    ['DE:237,1022-10,1020-30', ['conflicting_modifiers']],
  ])('%j → %j', (input, expected) => {
    expect(codes(input)).toEqual(expected)
  })

  test('every code has a level, every finding the level of its code', () => {
    expect(trafficSignValueFindingCodes).toEqual(Object.keys(trafficSignValueFindingLevelByCode))
    const { findings } = validate('de:237, 1022-10;274[30];9999;;')
    expect(findings.length).toBeGreaterThan(3)
    for (const finding of findings) {
      expect(finding.level).toBe(trafficSignValueFindingLevelByCode[finding.code])
    }
  })

  test('findings point into the input value', () => {
    expect(validate('de:237, 1022-10;237').findings).toEqual([
      {
        code: 'whitespace',
        level: 'safe',
        start: 7,
        end: 15,
        part: ' 1022-10',
        partIndex: 1,
        suggestion: '1022-10',
        fix: 'de:237,1022-10;237',
      },
      {
        code: 'prefix_case',
        level: 'safe',
        start: 0,
        end: 6,
        part: 'de:237',
        partIndex: 0,
        suggestion: 'DE:237',
        fix: 'DE:237, 1022-10;237',
      },
      {
        code: 'duplicate_sign',
        level: 'warning',
        start: 16,
        end: 19,
        part: '237',
        partIndex: 2,
        otherPartIndex: 0,
      },
    ])
  })

  test('parts', () => {
    expect(
      validate(' de:239;;1022-10').parts.map(({ text, start, end, sign }) => [
        text,
        start,
        end,
        sign.signId,
      ]),
    ).toEqual([
      ['de:239', 1, 7, '239'],
      ['1022-10', 9, 16, '1022-10'],
    ])
  })

  test.each([
    'traffic_sign=DE:237',
    ' DE:237 ',
    ';DE:237;,',
    'DE:244.1;,1020-30',
    'de:237',
    'DE.237',
    'DE: 237',
    '237',
    'DE:239;DE:240',
    '237;DE:240',
    'DE:239;1022-10',
    'no',
    'DE:274[30]',
    'DE:1040-30[06:00-18:00]',
    'DE:237,240',
    'none;DE:237',
    'DE:237;none',
  ])('the fix of each finding removes it: %j', (input) => {
    const { findings } = validate(input)
    const withFix = findings.filter((finding) => finding.fix !== undefined)
    expect(withFix.length).toBeGreaterThan(0)
    const count = (value: string, code: string) => codes(value).filter((c) => c === code).length
    for (const { code, fix } of withFix) {
      expect(fix).not.toBe(input)
      expect(count(fix!, code)).toBe(count(input, code) - 1)
    }
  })

  test('confirmSuggestion applies safe and confirm fixes', () => {
    expect(validate('de:237, "Kfz frei";274[30]')).toMatchObject({
      suggestion: 'DE:237,"Kfz frei";274[30]',
      confirmSuggestion: 'DE:237,"Kfz-Verkehr frei";274-30',
    })
    expect(validate('DE:1022-10,237').confirmSuggestion).toBe('DE:1022-10;237')
    expect(validate('none;237').confirmSuggestion).toBe('DE:237')
    expect(validate('DE:237').confirmSuggestion).toBeUndefined()
  })

  test('works for other countries', () => {
    expect(validateTrafficSignValue('fr:B14[30]', 'FR').suggestion).toBe('FR:B14[30]')
    expect(validateTrafficSignValue('D:237', 'AT').findings[0]?.code).toBe('unknown_sign')
  })

  test('validateTrafficSignValueWithCatalogue() gives the same result', () => {
    const catalogue = countryDefinitions.DE
    for (const [input] of cases) {
      expect(
        validateTrafficSignValueWithCatalogue(input, { countryPrefix: 'DE', catalogue }),
      ).toEqual(validate(input))
    }
  })

  describe('a safe suggestion never loses a sign part', () => {
    const inputs = [
      ...cases.map(([input]) => input),
      'DE:437[Heinrich-Schicht-Straße];437[Bockhackerstraße]',
      'DE:262-7.5;262',
      'DE:240,1020-30;;DE:1022-10, 1024-10',
      'de:250;de:1020-30;de:1026-36',
      'DE:239,"Kfz frei";DE:274[30]',
      'city_limit;310;no',
    ]
    test.each(inputs)('%j', (input) => {
      const { suggestion } = validate(input)
      if (!suggestion) return
      // The suggestion has as many parts as the input has non-empty parts…
      const inputPartCount = input
        .split(/[,;]/)
        .filter((part) => part.trim().replace(/^(?:DE|D)\s*[.:]\s*/i, '') !== '').length
      expect(trafficSignTagToSigns(suggestion, 'DE')).toHaveLength(inputPartCount)
      // …and the converter reads the same signs with the same custom values from both.
      // The input's prefix is written correctly first, so the converter can read it at all.
      const signs = (value: string) =>
        trafficSignTagToSigns(value, 'DE')
          .map((sign) => `${sign.signId}[${sign.signValue ?? ''}]`)
          .sort()
      const inputWithPrefix = input.trim().replace(/^(?:DE|D)\s*[.:]\s*|^DE(?=\d)/i, 'DE:')
      expect(signs(suggestion)).toEqual(signs(inputWithPrefix))
    })
  })

  test('values written by this package have no safe or confirm findings', () => {
    const catalogue = countryDefinitions.DE
    const mainSigns = catalogue.filter((sign) => sign.kind === 'traffic_sign').slice(0, 20)
    const modifiers = catalogue.filter((sign) => sign.kind !== 'traffic_sign').slice(0, 20)
    const inputs = [
      ...catalogue.map((sign) => `DE:${sign.osmValuePart}`),
      ...mainSigns.flatMap((main) =>
        modifiers.map((modifier) => `DE:${main.osmValuePart};${modifier.osmValuePart}`),
      ),
    ]
    for (const input of inputs) {
      const written = signsToTrafficSignTagValue(trafficSignTagToSigns(input, 'DE'), 'DE')
      const fixable = validate(written).findings.filter(({ level }) => level !== 'warning')
      expect({ written, fixable }).toEqual({ written, fixable: [] })
    }
  })
})

describe('@osm-traffic-signs/converter/validate', () => {
  test('imports no catalogue', () => {
    const srcDir = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
    const seen = new Set<string>()
    const visit = (file: string) => {
      if (seen.has(file)) return
      seen.add(file)
      const source = readFileSync(file, 'utf8')
      for (const [, specifier] of source.matchAll(
        /^(?:import|export)(?! type)[^'"]*from '(\.[^']+)'/gm,
      )) {
        visit(path.resolve(path.dirname(file), specifier!.replace(/\.js$/, '.ts')))
      }
    }
    visit(path.join(srcDir, 'validate.ts'))
    const files = [...seen].map((file) => path.relative(srcDir, file))
    expect(files).toContain('validateTrafficSignValue/validateTrafficSignValueWithCatalogue.ts')
    expect(files.filter((file) => /countryDefinitions|trafficSignData[A-Z]{2}/.test(file))).toEqual(
      [],
    )
  })
})
