import { useCatalogueHtmlLang } from '@app/app/(signs)/_components/store/CountryPrefixContext'
import { useParamSigns } from '@app/app/(signs)/_components/store/useParamSigns.search'
import {
  getValuePromptInputAttributes,
  isOpeningHoursValuePromptFormat,
  SignStateType,
  type ValuePrompt,
} from '@osm-traffic-signs/converter'
import { lazy, Suspense, useEffect, useId, useState } from 'react'

// Brings the `opening_hours` library, which only signs with a time need
const ConditionalOpeningHoursValidationFeedback = lazy(
  () => import('@app/src/features/validation/ConditionalOpeningHoursValidationFeedback'),
)

type Props = {
  sign: SignStateType
  rowKey: string
}

type ValuePromptSign = SignStateType & {
  valuePrompt: ValuePrompt
}

const getCommittedInputValue = (sign: ValuePromptSign): string | number | undefined =>
  sign.signValue ?? sign.valuePrompt.defaultValue

// Number inputs drop a decimal comma in some browser locales, so floats use a text input
const decimalDraftPattern = /^-?\d*[.,]?\d*$/
const toDecimalValue = (value: string) => value.replace(',', '.').replace(/\.$/, '')

// Local draft buffers typing; URL `signs` search param updates via useParamSigns (TanStack navigate).
const SelectedSignValuePromptFields = ({
  sign,
  rowKey,
}: {
  sign: ValuePromptSign
  rowKey: string
}) => {
  const catalogueLang = useCatalogueHtmlLang()
  const inputId = useId()
  const { updateSignValue, updateSignValueDebounced, cancelPendingSignValueUpdate } =
    useParamSigns()
  const [draftValue, setDraftValue] = useState<string | number | null>(null)

  const inputValue = draftValue ?? getCommittedInputValue(sign)
  const { type: inputType, step: inputStep } = getValuePromptInputAttributes(
    sign.valuePrompt.format,
  )
  const isDecimal = sign.valuePrompt.format === 'float'
  const toSignValue = (value: string) => (isDecimal ? toDecimalValue(value) : value)

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value
    // A value from a link can hold a unit (`7.5 t`), deleting it has to work
    const isDeleting = nextValue.length < String(inputValue ?? '').length
    if (isDecimal && !isDeleting && !decimalDraftPattern.test(nextValue)) return
    setDraftValue(nextValue)
    updateSignValueDebounced(rowKey, toSignValue(nextValue))
  }

  const handleBlur = (event: React.ChangeEvent<HTMLInputElement>) => {
    cancelPendingSignValueUpdate(rowKey)
    updateSignValue(rowKey, toSignValue(event.target.value))
    setDraftValue(null)
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    cancelPendingSignValueUpdate(rowKey)
    updateSignValue(rowKey, toSignValue(String(inputValue)))
  }

  // Cancel pending navigate() if this field unmounts (sign removed).
  useEffect(() => {
    return () => cancelPendingSignValueUpdate(rowKey)
  }, [cancelPendingSignValueUpdate, rowKey])

  return (
    <form
      onSubmit={handleSubmit}
      className="group mt-2 rounded-sm border border-stone-400/50 p-1 text-sm leading-tight md:mx-1"
    >
      <label htmlFor={inputId} className="break-word">
        <span lang={catalogueLang}>{sign.valuePrompt.prompt}</span>:
      </label>
      <input
        id={inputId}
        onChange={handleChange}
        onBlur={handleBlur}
        type={isDecimal ? 'text' : inputType}
        inputMode={isDecimal ? 'decimal' : undefined}
        step={isDecimal ? undefined : inputStep}
        value={inputValue}
        className="block w-full rounded-md border-0 px-1 py-1.5 text-center text-gray-900 shadow-xs ring-1 ring-gray-300 ring-inset placeholder:text-gray-400 focus:ring-2 focus:ring-indigo-600 focus:ring-inset sm:leading-6"
      />
      {isOpeningHoursValuePromptFormat(sign.valuePrompt.format) && (
        <Suspense>
          <ConditionalOpeningHoursValidationFeedback inputValue={String(inputValue ?? '')} />
        </Suspense>
      )}
    </form>
  )
}

export const SelectedSignValuePrompt = ({ sign, rowKey }: Props) => {
  if (!('valuePrompt' in sign && sign.valuePrompt)) {
    return null
  }

  return <SelectedSignValuePromptFields sign={sign as ValuePromptSign} rowKey={rowKey} />
}
