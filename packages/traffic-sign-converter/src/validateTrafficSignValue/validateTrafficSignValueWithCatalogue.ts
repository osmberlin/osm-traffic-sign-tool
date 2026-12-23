import type { CountryPrefixType } from '../data-definitions/countryDefinitions.js'
import { generalRedirects } from '../data-definitions/generalRedirects.js'
import { namedTrafficSignValues } from '../data-definitions/namedTrafficSignValues.js'
import type { SignStateType, SignType } from '../data-definitions/TrafficSignDataTypes.js'
import { signsToTrafficSignTagValue } from '../signsToTrafficSignTag/signsToTrafficSignTagValue.js'
import { trafficSignTagToSignsWithCatalogue } from '../trafficSignTagToSigns/trafficSignTagToSignsWithCatalogue.js'

/**
 * - `safe`: may be applied without a person looking at it, for example as a MapRoulette tag fix.
 *   Never drops a sign part and never changes which sign is meant, only how it is written.
 * - `confirm`: a person should confirm it, for example in an editor.
 * - `warning`: something looks wrong, but there is no fix.
 */
export const trafficSignValueFindingLevels = ['safe', 'confirm', 'warning'] as const
export type TrafficSignValueFindingLevel = (typeof trafficSignValueFindingLevels)[number]

/** Every finding code with its level. The examples are for `DE`. */
export const trafficSignValueFindingLevelByCode = {
  /** `traffic_sign=DE:237` → `DE:237` */
  key_included: 'safe',
  /** `DE:237, 1022-10` → `DE:237,1022-10` */
  whitespace: 'safe',
  /** `;DE:237;` → `DE:237`, `DE:244.1;,1020-30` → `DE:244.1,1020-30` */
  empty_part: 'safe',
  /** `de:237` → `DE:237` */
  prefix_case: 'safe',
  /** `DE.237`, `DE: 237`, `DE237` and for Germany `D:237`, `D.237` → `DE:237` */
  prefix_malformed: 'safe',
  /** `237` → `DE:237`. Only when the first sign that is not a named value is a known sign, never for free text or numbers like `30`. */
  prefix_missing: 'safe',
  /** `DE:239;DE:240` → `DE:239;240` */
  prefix_repeated: 'safe',
  /** `237;DE:240` → `DE:237;240`. The prefix only moves to a known sign, `Radweg;DE:240` stays. */
  prefix_misplaced: 'safe',
  /** `DE:239;1022-10` → `DE:239,1022-10`. Only when the group before starts with a known main sign. */
  supplementary_separator: 'safe',
  /** `no` → `none` */
  named_value: 'safe',
  /** The catalogue knows the part under another spelling (a redirect): `274[30]` → `274-30`, `"Kfz frei"` → `"Kfz-Verkehr frei"` */
  alternative_value: 'confirm',
  /** `1040-30[06:00-18:00]` → `1040-30[6-18]` */
  value_format: 'confirm',
  /** `DE:1022-10,237` → `DE:1022-10;237` */
  main_sign_separator: 'confirm',
  /** `none;DE:237` → `DE:237` */
  none_with_signs: 'confirm',
  /** `DE:274[30;240`: a `[` or `"` is not closed (or a `]` not opened). No other finding is reported for such a value. */
  unbalanced_syntax: 'warning',
  /** `AT:…` checked against `DE`. No other finding is reported for such a value. */
  foreign_prefix: 'warning',
  /** `DE:9999`, `DE:Radweg`. Quoted free text and named values are fine. */
  unknown_sign: 'warning',
  /** `DE:237;237`. `otherPartIndex` is the first one. */
  duplicate_sign: 'warning',
  /** `DE:1020-30` without a main sign before it */
  supplementary_without_main_sign: 'warning',
  /** One sign with more than one supplementary sign (`showSignsToTagsWarning`): check the tags of `signsToTags`. */
  conflicting_modifiers: 'warning',
  /** The value has no sign at all, for example `;`. An empty string has no findings. */
  empty_value: 'warning',
} as const satisfies Record<string, TrafficSignValueFindingLevel>

export type TrafficSignValueFindingCode = keyof typeof trafficSignValueFindingLevelByCode

export const trafficSignValueFindingCodes = Object.keys(
  trafficSignValueFindingLevelByCode,
) as TrafficSignValueFindingCode[]

export type TrafficSignValueFinding = {
  code: TrafficSignValueFindingCode
  level: TrafficSignValueFindingLevel
  /** Character offsets into the input `value`; `part` is `value.slice(start, end)` */
  start: number
  end: number
  part: string
  /** Index into `parts` */
  partIndex?: number
  /** The other part of `duplicate_sign` and `supplementary_separator` */
  otherPartIndex?: number
  /** The replacement for `part` */
  suggestion?: string
  /** The input `value` with only this finding applied. Other findings stay, so the result is not always clean. */
  fix?: string
}

export type TrafficSignValuePart = {
  /** As written in the input, without surrounding whitespace */
  text: string
  /** Character offsets into the input `value` */
  start: number
  end: number
  /** The sign the converter reads from this part, after `safe` fixes; `recognized: false` for unknown signs and named values */
  sign: SignStateType
}

export type TrafficSignValueValidation = {
  /** The input */
  value: string
  /** The non-empty sign parts of the input, in order */
  parts: TrafficSignValuePart[]
  /** The value with all `safe` findings applied. Only set when it differs from `value`. */
  suggestion?: string
  /** The value with all `safe` and `confirm` findings applied. Only set when it differs from `suggestion ?? value`. */
  confirmSuggestion?: string
  findings: TrafficSignValueFinding[]
}

type Separator = ',' | ';'
type Token = { text: string; start: number; end: number; separator: Separator | undefined }
type Edit = { start: number; end: number; text: string }

/** Split on `,` and `;` outside of `[]` and `""`, keep the offsets and the separator before each token */
const tokenize = (value: string, offset: number) => {
  const tokens: Token[] = []
  let start = offset
  let separator: Separator | undefined
  let bracketDepth = 0
  let inQuotes = false
  let strayBracket = false
  for (let index = offset; index < value.length; index++) {
    const char = value[index]
    if (char === '"') inQuotes = !inQuotes
    if (inQuotes) continue
    if (char === '[') bracketDepth++
    if (char === ']') {
      if (bracketDepth === 0) strayBracket = true
      bracketDepth = Math.max(0, bracketDepth - 1)
    }
    if (bracketDepth === 0 && (char === ',' || char === ';')) {
      tokens.push({ text: value.slice(start, index), start, end: index, separator })
      start = index + 1
      separator = char
    }
  }
  tokens.push({ text: value.slice(start), start, end: value.length, separator })
  return { tokens, balanced: bracketDepth === 0 && !inQuotes && !strayBracket }
}

const applyEdits = (value: string, edits: Edit[]) =>
  [...edits]
    .sort((a, b) => b.start - a.start)
    .reduce(
      (result, { start, end, text }) => result.slice(0, start) + text + result.slice(end),
      value,
    )

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Other spellings of the country prefix seen in OSM data */
const prefixAliases: Partial<Record<CountryPrefixType, string[]>> = { DE: ['D'] }

type PrefixMatch = { length: number; code?: 'prefix_case' | 'prefix_malformed' }

const matchPrefix = (text: string, countryPrefix: CountryPrefixType): PrefixMatch | undefined => {
  if (text.startsWith(`${countryPrefix}:`) && !/^\s/.test(text.slice(countryPrefix.length + 1))) {
    return { length: countryPrefix.length + 1 }
  }
  const names = [countryPrefix, ...(prefixAliases[countryPrefix] ?? [])].map(escapeRegExp)
  const separated = new RegExp(`^(?:${names.join('|')})\\s*[:.]\\s*`, 'i').exec(text)
  if (separated) {
    const isCase = separated[0].toUpperCase() === `${countryPrefix}:`
    return { length: separated[0].length, code: isCase ? 'prefix_case' : 'prefix_malformed' }
  }
  const glued = new RegExp(`^${escapeRegExp(countryPrefix)}(?=\\d)`, 'i').exec(text)
  if (glued) return { length: glued[0].length, code: 'prefix_malformed' }
  return undefined
}

const namedValueRedirects = new Map(
  generalRedirects
    .filter(({ to }) => namedTrafficSignValues.includes(to))
    .map(({ from, to }) => [from.toLowerCase(), to]),
)

const canonicalNamedValue = (core: string) => {
  const lower = core.toLowerCase()
  if (namedTrafficSignValues.includes(lower)) return lower
  return namedValueRedirects.get(lower)
}

const isNamedValue = (core: string) => namedTrafficSignValues.includes(core)
const isQuoted = (core: string) => core.length > 1 && core.startsWith('"') && core.endsWith('"')
const isSupplementary = (sign: SignStateType) => sign.recognized && sign.kind !== 'traffic_sign'

type JoinPart = { core: string; separator: Separator | undefined; partIndex: number }
const join = (parts: JoinPart[], prefix: string | undefined, prefixIndex: number | undefined) => {
  return parts
    .map(({ core, separator, partIndex }, index) => {
      const separatorString = index === 0 ? '' : (separator ?? ';')
      const prefixString = prefix && partIndex === prefixIndex ? `${prefix}:` : ''
      return `${separatorString}${prefixString}${core}`
    })
    .join('')
}

export type ValidateTrafficSignValueOptions = {
  countryPrefix: CountryPrefixType
  /** The sign catalogue of `countryPrefix`, for example `trafficSignData` of `@osm-traffic-signs/converter/data/DE`. Cached by identity. */
  catalogue: readonly SignType[]
}

/**
 * `validateTrafficSignValue` over a catalogue you pass in. Imports no catalogue itself.
 * The value syntax is the same for every `traffic_sign*` key, so this works for `traffic_sign:forward` too.
 */
export const validateTrafficSignValueWithCatalogue = (
  value: string,
  { countryPrefix, catalogue }: ValidateTrafficSignValueOptions,
): TrafficSignValueValidation => {
  const findings: TrafficSignValueFinding[] = []
  const add = (
    code: TrafficSignValueFindingCode,
    {
      start,
      end,
      partIndex,
      otherPartIndex,
      suggestion,
      edits,
    }: {
      start: number
      end: number
      partIndex?: number
      otherPartIndex?: number
      suggestion?: string
      edits?: Edit[]
    },
  ) => {
    findings.push({
      code,
      level: trafficSignValueFindingLevelByCode[code],
      start,
      end,
      part: value.slice(start, end),
      ...(partIndex !== undefined ? { partIndex } : {}),
      ...(otherPartIndex !== undefined ? { otherPartIndex } : {}),
      ...(suggestion !== undefined ? { suggestion } : {}),
      ...(edits ? { fix: applyEdits(value, edits) } : {}),
    })
  }
  if (value === '') return { value, parts: [], findings }
  // A part with `=` is no sign; `trafficSignTagToSigns` would strip it as a key
  const parse = (core: string): SignStateType =>
    (core.includes('=')
      ? undefined
      : trafficSignTagToSignsWithCatalogue(core, countryPrefix, catalogue)[0]) ?? {
      recognized: false,
      osmValuePart: core,
      signId: null,
      signValue: core,
      kind: 'traffic_sign',
      descriptiveName: core,
      svgName: null,
    }

  // The key of a pasted tag, `traffic_sign:forward=DE:237`
  const key = /^\s*(?:[a-z_]+:)*traffic_sign(?::[a-z_]+)*\s*=/i.exec(value)
  const bodyStart = key ? key[0].length : 0
  if (key)
    add('key_included', {
      start: 0,
      end: bodyStart,
      suggestion: '',
      edits: [{ start: 0, end: bodyStart, text: '' }],
    })

  // PARTS: whitespace, empty parts, prefix, named values
  type Part = {
    raw: Token
    text: string
    start: number
    end: number
    /** Offset of the separator before this part */
    separatorAt: number
    separator: Separator | undefined
    prefix: PrefixMatch | undefined
    coreStart: number
    /** As written, without prefix */
    rawCore: string
    /** After the named value fix */
    core: string
  }
  const parts: Part[] = []
  const { tokens, balanced } = tokenize(value, bodyStart)
  if (!balanced) {
    add('unbalanced_syntax', { start: bodyStart, end: value.length })
    return { value, parts: [], findings }
  }
  let emptyBefore = false
  for (const token of tokens) {
    const text = token.text.trim()
    const prefix = matchPrefix(text, countryPrefix)
    const rawCore = text.slice(prefix?.length ?? 0)
    // A part without a sign, also a lone prefix like `DE:`
    if (rawCore === '') {
      emptyBefore = true
      continue
    }
    const previous = parts.at(-1)
    if (emptyBefore) {
      // In a run of separators the last one wins (same as TILDA's Lua sanitizer)
      const runStart = previous ? previous.raw.end : bodyStart
      const replacement = previous ? (token.separator ?? '') : ''
      add('empty_part', {
        start: runStart,
        end: token.start,
        suggestion: replacement,
        edits: [{ start: runStart, end: token.start, text: replacement }],
      })
      emptyBefore = false
    }
    const start = token.start + token.text.indexOf(text)
    const end = start + text.length
    if (text !== token.text) {
      add('whitespace', {
        start: token.start,
        end: token.end,
        partIndex: parts.length,
        suggestion: text,
        edits: [{ start: token.start, end: token.end, text }],
      })
    }
    parts.push({
      raw: token,
      text,
      start,
      end,
      separatorAt: token.start - 1,
      separator: previous ? token.separator : undefined,
      prefix,
      coreStart: start + (prefix?.length ?? 0),
      rawCore,
      core: rawCore,
    })
  }
  const lastPart = parts.at(-1)
  if (lastPart && emptyBefore) {
    add('empty_part', {
      start: lastPart.raw.end,
      end: value.length,
      suggestion: '',
      edits: [{ start: lastPart.raw.end, end: value.length, text: '' }],
    })
  }

  const firstPart = parts[0]
  if (!firstPart) {
    add('empty_value', { start: bodyStart, end: value.length })
    return { value, parts: [], findings }
  }

  const foreignPrefix = /^([A-Z]{2})\s*:/.exec(firstPart.text)
  if (!firstPart.prefix && foreignPrefix && foreignPrefix[1] !== countryPrefix) {
    add('foreign_prefix', { start: firstPart.start, end: firstPart.end, partIndex: 0 })
    return {
      value,
      parts: parts.map(({ text, start, end }) => ({ text, start, end, sign: parse(text) })),
      findings,
    }
  }

  parts.forEach((part, partIndex) => {
    const named = canonicalNamedValue(part.rawCore)
    if (!named || named === part.rawCore) return
    add('named_value', {
      start: part.coreStart,
      end: part.end,
      partIndex,
      suggestion: named,
      edits: [{ start: part.coreStart, end: part.end, text: named }],
    })
    part.core = named
  })

  const signs = parts.map(({ core }) => parse(core))

  // PREFIX: once, on the first sign that is not a named value, if that is a known sign
  const carrierIndex = parts.findIndex(({ core }) => !isNamedValue(core))
  const carrier = parts[carrierIndex]
  const carrierIsSign = !!carrier && signs[carrierIndex]!.recognized
  const anyPrefix = parts.some(({ prefix }) => prefix)
  // Where the prefix goes: the carrier, unless the carrier is free text and the prefix stands elsewhere
  let prefixIndex: number | undefined
  if (carrier && (carrier.prefix || carrierIsSign)) {
    prefixIndex = carrierIndex
  } else if (anyPrefix) {
    const firstPrefixed = parts.findIndex(({ prefix, core }) => prefix && !isNamedValue(core))
    prefixIndex = firstPrefixed === -1 ? undefined : firstPrefixed
  }
  const prefixPart = prefixIndex === undefined ? undefined : parts[prefixIndex]
  let usePrefix = anyPrefix && prefixPart !== undefined
  if (carrier && carrierIsSign && !anyPrefix) {
    add('prefix_missing', {
      start: carrier.start,
      end: carrier.end,
      partIndex: carrierIndex,
      suggestion: `${countryPrefix}:${carrier.text}`,
      edits: [{ start: carrier.start, end: carrier.start, text: `${countryPrefix}:` }],
    })
    usePrefix = true
  }
  if (prefixPart?.prefix?.code) {
    add(prefixPart.prefix.code, {
      start: prefixPart.start,
      end: prefixPart.end,
      partIndex: prefixIndex,
      suggestion: `${countryPrefix}:${prefixPart.rawCore}`,
      edits: [{ start: prefixPart.start, end: prefixPart.coreStart, text: `${countryPrefix}:` }],
    })
  }
  parts.forEach((part, partIndex) => {
    if (!part.prefix || partIndex === prefixIndex) return
    const removePrefix = { start: part.start, end: part.coreStart, text: '' }
    const moved = prefixPart !== undefined && !prefixPart.prefix
    add(moved ? 'prefix_misplaced' : 'prefix_repeated', {
      start: part.start,
      end: part.end,
      partIndex,
      suggestion: part.rawCore,
      edits: moved
        ? [
            removePrefix,
            { start: prefixPart.start, end: prefixPart.start, text: `${countryPrefix}:` },
          ]
        : [removePrefix],
    })
  })

  // SEPARATORS: a supplementary sign after `;` belongs to the main sign before it
  let groupHead: number | undefined
  parts.forEach((part, partIndex) => {
    const head = groupHead === undefined ? undefined : signs[groupHead]
    const attach =
      part.separator === ';' &&
      isSupplementary(signs[partIndex]!) &&
      !!head?.recognized &&
      head.kind === 'traffic_sign'
    if (attach) {
      add('supplementary_separator', {
        start: part.start,
        end: part.end,
        partIndex,
        otherPartIndex: partIndex - 1,
        edits: [{ start: part.separatorAt, end: part.separatorAt + 1, text: ',' }],
      })
      part.separator = ','
    } else if (partIndex === 0 || part.separator === ';') {
      groupHead = partIndex
    }
  })

  const prefix = usePrefix ? countryPrefix : undefined
  const safeValue = join(
    parts.map(({ core, separator }, partIndex) => ({ core, separator, partIndex })),
    prefix,
    prefixIndex,
  )

  // CONFIRM: normalizations of this package
  const hasRealSign = parts.some(({ core }) => !isNamedValue(core))
  const prefixPattern = new RegExp(`^${escapeRegExp(countryPrefix)}:`)
  const confirmParts = parts.map((part, partIndex) => {
    const sign = signs[partIndex]!
    let core = part.core
    let separator = part.separator
    let dropped = false
    if (sign.recognized) {
      const normalized = signsToTrafficSignTagValue([sign], countryPrefix).replace(
        prefixPattern,
        '',
      )
      // Do not add the catalogue's example value to a sign written without one: `1004-30` ↛ `1004-30[100]`
      const coreWithoutValue = part.core.replace(/\[\s*\]$/, '')
      const addsDefaultValue =
        !coreWithoutValue.includes('[') && normalized.startsWith(`${coreWithoutValue}[`)
      if (normalized !== part.core && !addsDefaultValue) {
        add(sign.matchdByAlternativeKey ? 'alternative_value' : 'value_format', {
          start: part.coreStart,
          end: part.end,
          partIndex,
          suggestion: normalized,
          edits: [{ start: part.coreStart, end: part.end, text: normalized }],
        })
        core = normalized
      }
      if (sign.kind === 'traffic_sign' && separator === ',') {
        add('main_sign_separator', {
          start: part.start,
          end: part.end,
          partIndex,
          edits: [{ start: part.separatorAt, end: part.separatorAt + 1, text: ';' }],
        })
        separator = ';'
      }
    }
    if (part.core === 'none' && hasRealSign) {
      const next = parts[partIndex + 1]
      const removal =
        partIndex > 0
          ? { start: part.separatorAt, end: part.raw.end, text: '' }
          : { start: part.raw.start, end: next ? next.raw.start : value.length, text: '' }
      add('none_with_signs', {
        start: part.start,
        end: part.end,
        partIndex,
        suggestion: '',
        edits: [removal],
      })
      dropped = true
    }
    return { core, separator, partIndex, dropped }
  })
  const keptConfirmParts = confirmParts.filter(({ dropped }) => !dropped)
  const confirmValue = join(keptConfirmParts, prefix, prefixIndex)

  // WARNINGS
  const firstIndexByCore = new Map<string, number>()
  keptConfirmParts.forEach(({ core, separator, partIndex }, keptIndex) => {
    const part = parts[partIndex]!
    const sign = signs[partIndex]!
    const location = { start: part.start, end: part.end, partIndex }
    if (!sign.recognized && !isNamedValue(core) && !isQuoted(core)) add('unknown_sign', location)
    const firstIndex = firstIndexByCore.get(core)
    if (firstIndex !== undefined) {
      add('duplicate_sign', { ...location, otherPartIndex: firstIndex })
    } else {
      firstIndexByCore.set(core, partIndex)
    }
    const previous = keptConfirmParts[keptIndex - 1]
    if (isSupplementary(sign) && (!previous || isNamedValue(previous.core) || separator === ';')) {
      add('supplementary_without_main_sign', location)
    }
  })

  // Same groups as `showSignsToTagsWarning`: a main sign starts a group, modifiers join it
  const groups: number[][] = []
  for (const { core, separator, partIndex } of keptConfirmParts) {
    const sign = signs[partIndex]!
    const kind =
      sign.recognized || isNamedValue(core)
        ? sign.kind
        : separator === ','
          ? 'exception_modifier'
          : 'traffic_sign'
    const group = groups.at(-1)
    if (kind === 'traffic_sign' || !group) {
      groups.push([partIndex])
    } else {
      group.push(partIndex)
    }
  }
  for (const group of groups) {
    const modifiers = group.filter((partIndex) => {
      const sign = signs[partIndex]!
      return sign.recognized ? sign.kind !== 'traffic_sign' : parts[partIndex]!.separator === ','
    })
    if (modifiers.length < 2) continue
    add('conflicting_modifiers', {
      start: parts[group[0]!]!.start,
      end: parts[group.at(-1)!]!.end,
      partIndex: group[0]!,
    })
  }

  return {
    value,
    parts: parts.map(({ text, start, end }, partIndex) => ({
      text,
      start,
      end,
      sign: signs[partIndex]!,
    })),
    ...(safeValue !== value ? { suggestion: safeValue } : {}),
    ...(confirmValue !== safeValue ? { confirmSuggestion: confirmValue } : {}),
    findings,
  }
}
