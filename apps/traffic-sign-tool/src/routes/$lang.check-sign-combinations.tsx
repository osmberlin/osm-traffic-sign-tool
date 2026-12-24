import { PageCheckSignCombinations } from '@app/app/(signs)/_components/PageCheckSignCombinations'
import * as m from '@app/paraglide/messages'
import { getCatalogue } from '@app/src/features/catalogue/catalogue'
import { getCatalogueLabel } from '@app/src/features/i18n/catalogueLabels'
import { deSearchSchema } from '@app/src/features/searchParams/deSearch'
import { buildNoindexPageHead } from '@app/src/features/seo/seoHead'
import { type CountryPrefixType, type SignType } from '@osm-traffic-signs/converter'
import { createFileRoute } from '@tanstack/react-router'

function LangCheckSignCombinationsRouteComponent() {
  const trafficSignData = Route.useLoaderData() as SignType[]
  const { countryPrefix } = Route.useRouteContext()
  return (
    <PageCheckSignCombinations countryPrefix={countryPrefix} trafficSignData={trafficSignData} />
  )
}

export const Route = createFileRoute('/$lang/check-sign-combinations')({
  head: ({ match }) => {
    const countryPrefix = match.params.lang as CountryPrefixType
    const catalogueName = getCatalogueLabel(countryPrefix)
    return buildNoindexPageHead(m.page_combinations_qa_title({ catalogueName, countryPrefix }))
  },
  loader: ({ context }) => getCatalogue(context.countryPrefix),
  validateSearch: deSearchSchema,
  component: LangCheckSignCombinationsRouteComponent,
})
