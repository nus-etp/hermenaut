import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  buildFeedFiles,
  collectChangeItems,
  COMPANY_ITEM_LIMIT,
  escapeXml,
  renderRss,
  SITE_URL,
  WATCHLIST_ITEM_LIMIT,
} from './feeds.mjs'

function mover(slug, name, items) {
  return { slug, name, items }
}

function item(headline, url, signalType = 'Funding', sourceLabel = 'press') {
  return { headline, url, signalType, sourceLabel }
}

const editions = [
  {
    date: '2026-12-01',
    movers: [
      mover('acme', 'Acme', [
        item('Acme raises seed', 'https://news.example/a1'),
      ]),
      mover(undefined, 'Unlinked Co', [
        item('Ignored', 'https://news.example/x'),
      ]),
    ],
  },
  {
    date: '2026-12-02',
    movers: [
      mover('acme', 'Acme', [
        item('Acme raises seed', 'https://news.example/a1'),
        item('Acme hires CTO', 'https://news.example/a2', 'Hiring', 'careers'),
      ]),
      mover('beta', 'Beta & <Sons>', [
        item('Beta ships v2', undefined, 'Release'),
      ]),
    ],
  },
]

test('collects items newest first, skips unlinked movers and repeats', () => {
  const items = collectChangeItems(editions)
  assert.deepEqual(
    items.map((entry) => [entry.date, entry.slug, entry.headline]),
    [
      ['2026-12-02', 'acme', 'Acme raises seed'],
      ['2026-12-02', 'acme', 'Acme hires CTO'],
      ['2026-12-02', 'beta', 'Beta ships v2'],
    ],
  )
})

test('an item without a source url links to its edition', () => {
  const beta = collectChangeItems(editions).find(
    (entry) => entry.slug === 'beta',
  )
  assert.equal(beta.url, `${SITE_URL}/digests/2026-12-02/`)
  assert.equal(beta.id, 'beta:2026-12-02:Beta ships v2')
})

test('builds a watchlist feed and one feed pair per company', () => {
  const files = buildFeedFiles(editions)
  assert.deepEqual([...files.keys()].sort(), [
    'c/acme.json',
    'c/acme.xml',
    'c/beta.json',
    'c/beta.xml',
    'watchlist.json',
    'watchlist.xml',
  ])
  const watchlist = files.get('watchlist.json')
  assert.equal(watchlist.version, 'https://jsonfeed.org/version/1.1')
  assert.equal(watchlist.feed_url, `${SITE_URL}/feeds/watchlist.json`)
  assert.equal(watchlist.items[0].title, 'Acme raises seed')
  assert.equal(watchlist.items[2].title, 'Beta & <Sons>: Beta ships v2')
  assert.equal(watchlist.items[0].date_published, '2026-12-02T00:00:00.000Z')
  assert.match(
    watchlist.items[1].content_text,
    /Hiring signal for Acme, reported via careers/,
  )
  const acme = files.get('c/acme.json')
  assert.equal(acme.home_page_url, `${SITE_URL}/c/acme/`)
  assert.equal(acme.items[0].title, 'Acme raises seed')
  assert.equal(acme.items[0]._hermenaut.brief_url, `${SITE_URL}/c/acme/`)
})

test('caps watchlist and company feeds', () => {
  const many = Array.from({ length: WATCHLIST_ITEM_LIMIT + 20 }, (_, index) =>
    item(`Story ${index}`, `https://news.example/${index}`),
  )
  const files = buildFeedFiles([
    { date: '2026-12-03', movers: [mover('acme', 'Acme', many)] },
  ])
  assert.equal(files.get('watchlist.json').items.length, WATCHLIST_ITEM_LIMIT)
  assert.equal(files.get('c/acme.json').items.length, COMPANY_ITEM_LIMIT)
})

test('escapes markup and strips characters XML cannot carry', () => {
  assert.equal(
    escapeXml(`a & b <c> "d" 'e'\u0001`),
    'a &amp; b &lt;c&gt; &quot;d&quot; &apos;e&apos;',
  )
})

test('renders RSS with escaped titles and a self link', () => {
  const rss = buildFeedFiles(editions).get('c/beta.xml')
  assert.match(rss, /^<\?xml version="1.0" encoding="UTF-8"\?>/)
  assert.match(
    rss,
    /<title>hermenaut · Beta &amp; &lt;Sons&gt; changes<\/title>/,
  )
  assert.match(
    rss,
    /<atom:link href="https:\/\/labs\.nusx\.edu\.sg\/hermenaut\/feeds\/c\/beta\.xml" rel="self"/,
  )
  assert.match(rss, /<pubDate>Wed, 02 Dec 2026 00:00:00 GMT<\/pubDate>/)
  assert.equal((rss.match(/<item>/g) ?? []).length, 1)
})

test('an empty feed still renders valid channel metadata', () => {
  const rss = renderRss({
    title: 't',
    description: 'd',
    homePageUrl: `${SITE_URL}/`,
    path: 'watchlist.xml',
    items: [],
    includeCompany: true,
  })
  assert.match(
    rss,
    /<lastBuildDate>Thu, 01 Jan 1970 00:00:00 GMT<\/lastBuildDate>/,
  )
  assert.doesNotMatch(rss, /<item>/)
})
