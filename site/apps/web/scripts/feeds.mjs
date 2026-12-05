export const SITE_URL = 'https://labs.nusx.edu.sg/hermenaut'
export const WATCHLIST_ITEM_LIMIT = 100
export const COMPANY_ITEM_LIMIT = 50

const XML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
}

const INVALID_XML_CHARACTERS =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g

export function escapeXml(value) {
  return String(value)
    .replace(INVALID_XML_CHARACTERS, '')
    .replace(/[&<>"']/g, (character) => XML_ESCAPES[character])
}

export function companyPageUrl(slug) {
  return `${SITE_URL}/c/${slug}/`
}

export function editionUrl(date) {
  return `${SITE_URL}/digests/${date}/`
}

export function feedUrl(path) {
  return `${SITE_URL}/feeds/${path}`
}

function editionTimestamp(date) {
  return new Date(`${date}T00:00:00Z`)
}

export function whyText(item) {
  const reason = `${item.signalType} signal for ${item.companyName}, reported via ${item.sourceLabel} in the ${item.date} edition.`
  return `${reason} Living brief: ${companyPageUrl(item.slug)}`
}

export function collectChangeItems(editions) {
  const items = []
  const seen = new Set()
  const newestFirst = [...editions].sort((a, b) => b.date.localeCompare(a.date))
  for (const edition of newestFirst) {
    for (const mover of edition.movers) {
      if (!mover.slug) continue
      for (const item of mover.items) {
        const id = `${mover.slug}:${item.url ?? `${edition.date}:${item.headline}`}`
        if (seen.has(id)) continue
        seen.add(id)
        items.push({
          id,
          slug: mover.slug,
          companyName: mover.name,
          date: edition.date,
          headline: item.headline,
          signalType: item.signalType,
          sourceLabel: item.sourceLabel,
          url: item.url ?? editionUrl(edition.date),
        })
      }
    }
  }
  return items
}

export function itemsBySlug(items) {
  const grouped = new Map()
  for (const item of items) {
    const list = grouped.get(item.slug) ?? []
    list.push(item)
    grouped.set(item.slug, list)
  }
  return grouped
}

function itemTitle(item, includeCompany) {
  const namedInHeadline = item.headline
    .toLowerCase()
    .startsWith(item.companyName.toLowerCase())
  return includeCompany && !namedInHeadline
    ? `${item.companyName}: ${item.headline}`
    : item.headline
}

export function renderJsonFeed({
  title,
  description,
  homePageUrl,
  path,
  items,
  includeCompany,
}) {
  return {
    version: 'https://jsonfeed.org/version/1.1',
    title,
    description,
    home_page_url: homePageUrl,
    feed_url: feedUrl(path),
    items: items.map((item) => ({
      id: item.id,
      url: item.url,
      external_url: item.url,
      title: itemTitle(item, includeCompany),
      content_text: whyText(item),
      date_published: editionTimestamp(item.date).toISOString(),
      tags: [item.signalType],
      _hermenaut: {
        company: item.companyName,
        slug: item.slug,
        signal_type: item.signalType,
        source: item.sourceLabel,
        edition: item.date,
        brief_url: companyPageUrl(item.slug),
      },
    })),
  }
}

export function renderRss({
  title,
  description,
  homePageUrl,
  path,
  items,
  includeCompany,
}) {
  const lastBuild = items.length ? editionTimestamp(items[0].date) : new Date(0)
  const entries = items.map((item) =>
    [
      '    <item>',
      `      <title>${escapeXml(itemTitle(item, includeCompany))}</title>`,
      `      <link>${escapeXml(item.url)}</link>`,
      `      <guid isPermaLink="false">${escapeXml(item.id)}</guid>`,
      `      <pubDate>${editionTimestamp(item.date).toUTCString()}</pubDate>`,
      `      <category>${escapeXml(item.signalType)}</category>`,
      `      <description>${escapeXml(whyText(item))}</description>`,
      '    </item>',
    ].join('\n'),
  )
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(title)}</title>`,
    `    <link>${escapeXml(homePageUrl)}</link>`,
    `    <description>${escapeXml(description)}</description>`,
    `    <atom:link href="${escapeXml(feedUrl(path))}" rel="self" type="application/rss+xml"/>`,
    `    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>`,
    ...entries,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n')
}

export function buildFeedFiles(editions) {
  const items = collectChangeItems(editions)
  const files = new Map()
  const watchlist = {
    title: 'hermenaut · watchlist changes',
    description:
      'Every new signal across the watchlist: what changed, its signal type and source, and the edition it appeared in.',
    homePageUrl: `${SITE_URL}/`,
    items: items.slice(0, WATCHLIST_ITEM_LIMIT),
    includeCompany: true,
  }
  files.set(
    'watchlist.json',
    renderJsonFeed({ ...watchlist, path: 'watchlist.json' }),
  )
  files.set('watchlist.xml', renderRss({ ...watchlist, path: 'watchlist.xml' }))
  for (const [slug, companyItems] of itemsBySlug(items)) {
    const companyFeed = {
      title: `hermenaut · ${companyItems[0].companyName} changes`,
      description: `New signals for ${companyItems[0].companyName}: what changed, its signal type and source, and the edition it appeared in.`,
      homePageUrl: companyPageUrl(slug),
      items: companyItems.slice(0, COMPANY_ITEM_LIMIT),
      includeCompany: false,
    }
    files.set(
      `c/${slug}.json`,
      renderJsonFeed({ ...companyFeed, path: `c/${slug}.json` }),
    )
    files.set(
      `c/${slug}.xml`,
      renderRss({ ...companyFeed, path: `c/${slug}.xml` }),
    )
  }
  return files
}
