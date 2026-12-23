import { useCountryPrefix } from '@app/app/(signs)/_components/store/CountryPrefixContext'
import { useParamQ } from '@app/app/(signs)/_components/store/useParamQ.search'
import { useParamQCountNumber } from '@app/app/(signs)/_components/store/useParamQCount.zustand'
import { useParamSigns } from '@app/app/(signs)/_components/store/useParamSigns.search'
import * as m from '@app/paraglide/messages'
import {
  appendSigns,
  signsFromSearchInput,
} from '@app/src/features/searchParams/signsFromSearchInput'
import { XMarkIcon } from '@heroicons/react/16/solid'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

export const SearchSignInput = () => {
  const { paramQ, setParamQ } = useParamQ()
  const searchSignsCount = useParamQCountNumber()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const { countryPrefix } = useCountryPrefix()
  const { paramSigns, setParamSigns } = useParamSigns()
  const [addedNotice, setAddedNotice] = useState<string | null>(null)

  // A pasted or entered `traffic_sign` value (`DE:250,1020-30`) selects its signs instead of searching
  const addSignsFromInput = (value: string) => {
    const signs = signsFromSearchInput(value, countryPrefix)
    if (!signs) return false

    const added = appendSigns(paramSigns, signs).filter((sign) => !paramSigns.includes(sign))
    const newParts = [...new Set(added.map((sign) => sign.osmValuePart))]
    setParamSigns((prevSigns) => appendSigns(prevSigns, signs), { clearSearchQuery: true })
    if (searchInputRef.current) {
      searchInputRef.current.value = ''
    }
    setAddedNotice(
      newParts.length
        ? m.search_signs_added({ list: newParts.join(', ') })
        : m.search_signs_already_selected(),
    )
    return true
  }

  // Keyboard shortcut: CMD + K or Ctrl + K
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault()
        if (searchInputRef.current) {
          searchInputRef.current.focus()
          searchInputRef.current.select()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const isMac = useSyncExternalStore(
    () => () => {},
    () => /Mac|iPod|iPhone|iPad/.test(window.navigator?.userAgent),
    () => false,
  )

  return (
    <div className="relative -mt-1.5 w-full">
      <div className="relative flex items-center">
        <input
          ref={searchInputRef}
          onChange={(event) => {
            setAddedNotice(null)
            setParamQ(event.target.value)
          }}
          onPaste={(event) => {
            const input = event.currentTarget
            const pasted = event.clipboardData.getData('text')
            const start = input.selectionStart ?? input.value.length
            const end = input.selectionEnd ?? input.value.length
            const nextValue = input.value.slice(0, start) + pasted + input.value.slice(end)
            if (addSignsFromInput(nextValue)) {
              event.preventDefault()
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              addSignsFromInput(event.currentTarget.value)
            }
          }}
          defaultValue={paramQ || ''}
          name="search"
          type="text"
          autoFocus={true}
          className="block w-full min-w-0 rounded-md border-0 px-2 py-1.5 text-left text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-600 focus:ring-inset sm:text-sm @sm/sign-selection:w-48"
          placeholder={m.search_placeholder()}
          title={m.search_input_title()}
        />
        <div className="absolute inset-y-0 right-0 flex items-center gap-1 py-1.5 pr-1.5">
          <kbd className="inline-flex min-h-5 items-center rounded-sm border border-gray-200 px-1 font-sans text-xs text-gray-400 select-none">
            {isMac ? '⌘K' : 'Ctrl+K'}
          </kbd>
          {paramQ && (
            <button
              type="button"
              aria-label={m.search_clear()}
              onClick={() => {
                setParamQ(null)
                if (searchInputRef.current) {
                  searchInputRef.current.value = ''
                }
              }}
              className="min-h-5 rounded-sm border border-gray-200 px-0.5 text-gray-400 hover:border-gray-200 hover:bg-gray-100 hover:text-gray-800"
            >
              <XMarkIcon className="size-4" />
            </button>
          )}
        </div>
      </div>
      <output className="absolute right-0.5 -bottom-4 text-xs text-indigo-700">
        {!paramQ && addedNotice}
      </output>
      {paramQ && !searchSignsCount && (
        <div className="absolute right-0.5 -bottom-4 text-xs text-indigo-700">
          {m.search_no_results()}
        </div>
      )}
    </div>
  )
}
