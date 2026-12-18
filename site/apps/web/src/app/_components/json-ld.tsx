import type { Company, Edition } from '~/lib/data'
import { SITE_URL } from '~/lib/site'

type JsonLdValue = Record<string, unknown>

function serialize(data: JsonLdValue) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export function JsonLd({ data }: { data: JsonLdValue }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serialize(data) }}
    />
  )
}

function companyPageUrl(slug: string) {
  return `${SITE_URL}/c/${slug}/`
}

function sameAsLinks(company: Company) {
  const { linkedin, crunchbase } = company.identifiers
  return [linkedin, crunchbase].filter((link): link is string => !!link)
}

function withoutEmpty(data: JsonLdValue): JsonLdValue {
  return Object.fromEntries(
    Object.entries(data).filter(
      ([, value]) =>
        value !== undefined &&
        value !== '' &&
        !(Array.isArray(value) && value.length === 0),
    ),
  )
}

export function organizationJsonLd(company: Company): JsonLdValue {
  return withoutEmpty({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: company.name,
    alternateName: company.aliases,
    description: company.thesis ?? company.description,
    url: company.identifiers.website,
    sameAs: sameAsLinks(company),
    areaServed: company.region,
    mainEntityOfPage: companyPageUrl(company.slug),
  })
}

function mentionedCompanies(edition: Edition) {
  return edition.movers.flatMap((mover) =>
    mover.slug
      ? [
          {
            '@type': 'Organization',
            name: mover.name,
            url: companyPageUrl(mover.slug),
          },
        ]
      : [],
  )
}

function countOf(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

function editionDescription(edition: Edition) {
  const moved = countOf(
    edition.companiesMoved,
    'watchlist company',
    'watchlist companies',
  )
  const signals = countOf(
    edition.signalCount,
    'sourced signal',
    'sourced signals',
  )
  return `${moved} moved on ${edition.date}, with ${signals}.`
}

export function editionJsonLd(edition: Edition): JsonLdValue {
  return withoutEmpty({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `hermenaut daily digest ${edition.date}`,
    url: `${SITE_URL}/digests/${edition.date}/`,
    datePublished: edition.date,
    description: editionDescription(edition),
    isPartOf: { '@type': 'WebSite', name: 'hermenaut', url: `${SITE_URL}/` },
    mentions: mentionedCompanies(edition),
  })
}
