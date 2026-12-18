import type { Company } from '~/lib/data'
import { companies, companyBySlug } from '~/lib/data'
import { cardFile, cardKey } from '~/lib/share'
import { renderShareCard } from '~/lib/share-card'

export const dynamic = 'force-static'
export const dynamicParams = false

export function generateStaticParams() {
  return companies
    .filter((company) => !company.hasInfographic)
    .map((company) => ({ file: cardFile(company.slug) }))
}

function companyEyebrow(company: Company) {
  return (
    [company.sector, company.region].filter(Boolean).join(' · ') ||
    'Watchlist company'
  )
}

function companyFootnote(company: Company) {
  return company.hasBrief ? 'Living brief' : 'On the NUSX watchlist'
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params
  const company = companyBySlug.get(cardKey(file))
  if (!company) return new Response('Not found', { status: 404 })
  return renderShareCard({
    eyebrow: companyEyebrow(company),
    title: company.name,
    subtitle: company.thesis ?? (company.description || undefined),
    footnote: companyFootnote(company),
  })
}
