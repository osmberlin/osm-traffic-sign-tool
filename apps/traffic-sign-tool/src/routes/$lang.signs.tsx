import { PageAllApp } from '@app/app/(signs)/_components/PageAllSigns'
import * as m from '@app/paraglide/messages'
import { getCatalogue } from '@app/src/features/catalogue/catalogue'
import { deSearchSchema } from '@app/src/features/searchParams/deSearch'
import { buildNoindexPageHead } from '@app/src/features/seo/seoHead'
import { createFileRoute } from '@tanstack/react-router'

function LangSignsRouteComponent() {
  const trafficSignData = Route.useLoaderData()
  const { countryPrefix } = Route.useRouteContext()
  return <PageAllApp countryPrefix={countryPrefix} trafficSignData={trafficSignData} />
}

export const Route = createFileRoute('/$lang/signs')({
  head: () => buildNoindexPageHead(m.footer_all_signs()),
  loader: ({ context }) => getCatalogue(context.countryPrefix),
  validateSearch: deSearchSchema,
  component: LangSignsRouteComponent,
})
