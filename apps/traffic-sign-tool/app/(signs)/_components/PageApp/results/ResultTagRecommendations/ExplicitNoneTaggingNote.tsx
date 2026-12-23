import { useCatalogueHtmlLang } from '@app/app/(signs)/_components/store/CountryPrefixContext'
import { useUiLocale } from '@app/app/_components/i18n/useUiLocale'
import * as m from '@app/paraglide/messages'
import { InformationCircleIcon } from '@heroicons/react/20/solid'
import { classifyTaggingSuggestionsQa, type SignStateType } from '@osm-traffic-signs/converter'

type Props = {
  paramSigns: SignStateType[]
}

const renderSignKeys = (keys: string[], catalogueLang: string, uiLocale: string) =>
  new Intl.ListFormat(uiLocale).formatToParts(keys).map((part, index) =>
    part.type === 'element' ? (
      <code key={index} lang={catalogueLang}>
        {part.value}
      </code>
    ) : (
      part.value
    ),
  )

export const ExplicitNoneTaggingNote = ({ paramSigns }: Props) => {
  const catalogueLang = useCatalogueHtmlLang()
  const uiLocale = useUiLocale()
  const hasMultipleSelectedSigns = paramSigns.length > 1
  const trafficSignKey = 'traffic_sign'

  const explicitNoneSignKeys = paramSigns
    .filter((sign) => sign.recognized)
    .filter((sign) => classifyTaggingSuggestionsQa(sign) === 'explicitNoSuggestions')
    .map((sign) => sign.osmValuePart)

  if (explicitNoneSignKeys.length === 0) {
    return null
  }

  return (
    <p className="mb-3 flex items-start gap-1 text-sm font-light text-stone-400">
      <InformationCircleIcon className="mt-0.5 size-4 shrink-0" />
      <span>
        {explicitNoneSignKeys.length === 1 && !hasMultipleSelectedSigns ? (
          <>
            {m.explicit_none_single_home_prefix()}
            <code lang={catalogueLang}>{explicitNoneSignKeys[0]}</code>
            {m.explicit_none_single_home_suffix({ trafficSignKey })}
          </>
        ) : explicitNoneSignKeys.length === 1 ? (
          <>
            {m.explicit_none_single_prefix()}
            <code lang={catalogueLang}>{explicitNoneSignKeys[0]}</code>
            {m.explicit_none_single_suffix({ trafficSignKey })}
          </>
        ) : (
          <>
            {m.explicit_none_multiple_prefix()}
            {renderSignKeys(explicitNoneSignKeys, catalogueLang, uiLocale)}{' '}
            {m.explicit_none_multiple_suffix({ trafficSignKey })}
          </>
        )}
      </span>
    </p>
  )
}
