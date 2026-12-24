import { trafficSignTagToSigns } from '@app/src/features/catalogue/catalogue'
import {
  CountryPrefixType,
  focusAreas,
  type FocusArea,
  SignStateType,
  signsToTrafficSignTagValue,
  questionsQaFilters,
  taggingSuggestionsQaFilters,
  type QuestionsQaFilter,
  type TaggingSuggestionsQaFilter,
} from '@osm-traffic-signs/converter'
import { z } from 'zod'
import { coerceAnswersSearchParam } from './answersParam'

export const combinationQaFilters = ['actionable', 'blocked', 'all'] as const
export type CombinationQaFilter = (typeof combinationQaFilters)[number]

// routerSearch uses JSON.parse on param values; bare numbers (e.g. q=241) become number
const searchString = z
  .preprocess((value) => (typeof value === 'number' ? String(value) : value), z.string().optional())
  .catch(undefined)

// Every field falls back to `undefined`, so a malformed URL does not end on the error page
export const deSearchSchema = z.object({
  q: z.coerce.string().optional().catch(undefined),
  signs: searchString,
  answers: z.preprocess(coerceAnswersSearchParam, z.string().optional()).catch(undefined),
  focus: searchString,
  qa: z.enum(taggingSuggestionsQaFilters).optional().catch(undefined),
  qqa: z.enum(questionsQaFilters).optional().catch(undefined),
  comb: z.enum(combinationQaFilters).optional().catch(undefined),
  /** Selected sign `osmValuePart` on check-sign-combinations and questions-qa */
  primary: z.coerce.string().optional().catch(undefined),
  /** Demo delay for `/$lang/pending` loader (ms) */
  hold: z.coerce.number().int().min(0).max(30_000).optional().catch(undefined),
})

export { taggingSuggestionsQaFilters, type TaggingSuggestionsQaFilter }
export { questionsQaFilters, type QuestionsQaFilter }
export { focusAreas, type FocusArea }

const focusAreaSet = new Set<string>(focusAreas)

const parseEnumParam = <const T extends readonly string[]>(
  value: string | undefined,
  allowed: T,
  fallback: T[number],
): T[number] =>
  value && (allowed as readonly string[]).includes(value) ? (value as T[number]) : fallback

const serializeEnumParam = <T extends string>(value: T, defaultValue: T): T | undefined =>
  value === defaultValue ? undefined : value

export const parseFocusParam = (value: string | undefined): FocusArea[] => {
  if (!value) {
    return []
  }

  const parsed = value
    .split(',')
    .map((part) => part.trim())
    .filter((part): part is FocusArea => focusAreaSet.has(part))

  return [...new Set(parsed)]
}

export const serializeFocusParam = (focuses: FocusArea[]): string | undefined => {
  if (focuses.length === 0) {
    return undefined
  }

  const sorted = [...new Set(focuses)].sort()
  return sorted.join(',')
}

export const parseTaggingQaParam = (value?: string) =>
  parseEnumParam(value, taggingSuggestionsQaFilters, 'all')

export const serializeTaggingQaParam = (filter: TaggingSuggestionsQaFilter) =>
  serializeEnumParam(filter, 'all')

export const parseCombinationQaParam = (value?: string) =>
  parseEnumParam(value, combinationQaFilters, 'actionable')

export const serializeCombinationQaParam = (filter: CombinationQaFilter) =>
  serializeEnumParam(filter, 'actionable')

export const parseQuestionsQaParam = (value?: string) =>
  parseEnumParam(value, questionsQaFilters, 'with')

export const serializeQuestionsQaParam = (filter: QuestionsQaFilter) =>
  serializeEnumParam(filter, 'with')

export type DeSearchSchema = z.infer<typeof deSearchSchema>

export const parseSignsParam = (
  input: string | undefined,
  countryPrefix: CountryPrefixType | undefined,
): SignStateType[] => {
  if (!input) {
    return []
  }

  const migratedInput = input.replaceAll('|', ';')
  return trafficSignTagToSigns(migratedInput, countryPrefix) satisfies SignStateType[]
}

export const serializeSignsParam = (
  trafficSigns: SignStateType[],
  countryPrefix: CountryPrefixType | undefined,
) => {
  const serialized = signsToTrafficSignTagValue(trafficSigns, countryPrefix)
  return serialized || undefined
}
