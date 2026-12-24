import { trafficSignTagToSigns } from '@app/src/features/catalogue/catalogue'
import { serializeAnswersParam } from '@app/src/features/searchParams/answersParam'
import {
  resolveMergedAnswers,
  writeAnswersCache,
} from '@app/src/features/searchParams/answersStorage'
import { parseSignsParam, serializeSignsParam } from '@app/src/features/searchParams/deSearch'
import { removeSignRow, updateSignRowValue } from '@app/src/features/searchParams/signRows'
import {
  type CountryPrefixType,
  QuestionAnswersBySign,
  SignStateType,
} from '@osm-traffic-signs/converter'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useRef } from 'react'
import { useCountryPrefix } from './CountryPrefixContext'

const DEFAULT_SIGN_VALUE_DEBOUNCE_MS = 2000

const normalizeSearchAnswers = (
  countryPrefix: CountryPrefixType,
  signs: SignStateType[],
  rawAnswers: string | QuestionAnswersBySign | undefined,
): { answers: QuestionAnswersBySign; serialized?: string } => {
  const merged = resolveMergedAnswers(countryPrefix, signs, rawAnswers)

  if (Object.keys(merged).length > 0) {
    writeAnswersCache(countryPrefix, merged)
  }

  const serialized = serializeAnswersParam(merged)
  return { answers: merged, serialized }
}

export const useParamSigns = () => {
  const { countryPrefix } = useCountryPrefix()
  const navigate = useNavigate({ from: '/$lang' })
  const search = useSearch({ from: '/$lang' })
  const rawSigns = search.signs
  const paramSigns = parseSignsParam(rawSigns, countryPrefix)
  const signValueUpdateTimersRef = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const setParamSigns = (
    value: SignStateType[] | ((prevValue: SignStateType[]) => SignStateType[]),
    options?: { clearSearchQuery?: boolean },
  ) => {
    void navigate({
      replace: true,
      resetScroll: false,
      search: (prev) => {
        const prevSigns = parseSignsParam(prev.signs, countryPrefix)
        const nextValue = typeof value === 'function' ? value(prevSigns) : value
        const { serialized: nextAnswers } = normalizeSearchAnswers(
          countryPrefix,
          nextValue,
          prev.answers,
        )

        return {
          ...prev,
          signs: serializeSignsParam(nextValue, countryPrefix),
          answers: nextAnswers,
          ...(options?.clearSearchQuery ? { q: undefined } : {}),
        }
      },
    })
  }

  const updateSignValue = (rowKey: string, newValue: string) => {
    setParamSigns((prevSigns) => updateSignRowValue(prevSigns, rowKey, newValue))
  }

  const removeSign = (rowKey: string) => {
    setParamSigns((prevSigns) => removeSignRow(prevSigns, rowKey))
  }

  const cancelPendingSignValueUpdate = (rowKey: string) => {
    const pending = signValueUpdateTimersRef.current.get(rowKey)
    if (pending) {
      clearTimeout(pending)
      signValueUpdateTimersRef.current.delete(rowKey)
    }
  }

  /**
   * TanStack Router has no built-in debounced search updates — delay navigate yourself.
   * @see https://tanstack.com/router/latest/docs/framework/react/guide/search-params
   */
  const updateSignValueDebounced = (
    rowKey: string,
    newValue: string,
    debounceMs: number = DEFAULT_SIGN_VALUE_DEBOUNCE_MS,
  ) => {
    cancelPendingSignValueUpdate(rowKey)
    signValueUpdateTimersRef.current.set(
      rowKey,
      setTimeout(() => {
        signValueUpdateTimersRef.current.delete(rowKey)
        updateSignValue(rowKey, newValue)
      }, debounceMs),
    )
  }

  const toggleOsmValuePart = (osmValuePart: string) => {
    // Check for exact match first
    const hasExactMatch = paramSigns.some((sign) => sign.osmValuePart === osmValuePart)

    // If no exact match, check if this osmValuePart redirects to something in state
    let osmValuePartToRemove = osmValuePart
    if (!hasExactMatch) {
      // Parse the osmValuePart to see if it redirects to something else
      const parsedSigns = trafficSignTagToSigns(osmValuePart, countryPrefix)
      if (parsedSigns.length > 0) {
        const redirectedOsmValuePart = parsedSigns[0].osmValuePart
        // Check if the redirected value exists in state
        if (paramSigns.some((sign) => sign.osmValuePart === redirectedOsmValuePart)) {
          osmValuePartToRemove = redirectedOsmValuePart
        }
      }
    }

    if (paramSigns.some((sign) => sign.osmValuePart === osmValuePartToRemove)) {
      setParamSigns((prevSigns) =>
        prevSigns.filter((sign) => sign.osmValuePart !== osmValuePartToRemove),
      )
    } else {
      const addSign = trafficSignTagToSigns(osmValuePart, countryPrefix)

      setParamSigns((prevSigns) => [...prevSigns, ...addSign])
    }
  }

  return {
    paramSigns,
    setParamSigns,
    toggleOsmValuePart,
    removeSign,
    updateSignValue,
    updateSignValueDebounced,
    cancelPendingSignValueUpdate,
  }
}
