import type { MetadataRoute } from 'next'

import {
  allEditions,
  allWeeks,
  companies,
  latestEdition,
  metricsDataAsOf,
} from '~/lib/data'
import { SITE_URL } from '~/lib/site'

export const dynamic = 'force-static'

type SitemapEntry = MetadataRoute.Sitemap[number]

function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`
}

function entry(path: string, lastModified?: string): SitemapEntry {
  return lastModified
    ? { url: absoluteUrl(path), lastModified }
    : { url: absoluteUrl(path) }
}

function staticEntries(): SitemapEntry[] {
  const latestDate = latestEdition()?.date
  return [
    entry('/', latestDate),
    entry('/metrics/', metricsDataAsOf),
    entry('/digests/', latestDate),
    entry('/weekly/', latestDate),
    entry('/about/'),
  ]
}

function editionEntries(): SitemapEntry[] {
  return allEditions().map((edition) =>
    entry(`/digests/${edition.date}/`, edition.date),
  )
}

function weekEntries(): SitemapEntry[] {
  return allWeeks().map((week) =>
    entry(`/weekly/${week.key}/`, [...week.editionDates].sort().at(-1)),
  )
}

function companyEntries(): SitemapEntry[] {
  return companies
    .filter((company) => company.hasBrief)
    .map((company) => entry(`/c/${company.slug}/`, company.lastUpdated))
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...staticEntries(),
    ...editionEntries(),
    ...weekEntries(),
    ...companyEntries(),
  ]
}
