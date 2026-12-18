import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  BADGE_HEIGHT,
  buildBadgeFiles,
  formatSignalDate,
  renderBadge,
} from './badges.mjs'

function widthOf(svg) {
  return Number(/<svg[^>]* width="(\d+)"/.exec(svg)?.[1])
}

test('formatSignalDate renders d MMM yyyy without a leading zero', () => {
  assert.equal(formatSignalDate('2026-12-03'), '3 Dec 2026')
  assert.equal(formatSignalDate('2026-01-15T10:00:00Z'), '15 Jan 2026')
})

test('formatSignalDate returns undefined for missing or malformed dates', () => {
  assert.equal(formatSignalDate(undefined), undefined)
  assert.equal(formatSignalDate('not a date'), undefined)
  assert.equal(formatSignalDate('2026-13-01'), undefined)
})

test('renderBadge includes the tracked label and the last signal date', () => {
  const svg = renderBadge({
    companyName: 'Acme',
    latestSignalDate: '2026-12-03',
  })
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/)
  assert.match(svg, />tracked by hermenaut</)
  assert.match(svg, />last signal 3 Dec 2026</)
  assert.match(svg, new RegExp(` height="${BADGE_HEIGHT}"`))
  assert.match(
    svg,
    /<title>Acme is tracked by hermenaut, last signal 3 Dec 2026<\/title>/,
  )
})

test('renderBadge without a signal date is narrower and omits the date', () => {
  const withDate = renderBadge({
    companyName: 'Acme',
    latestSignalDate: '2026-12-03',
  })
  const withoutDate = renderBadge({ companyName: 'Acme' })
  assert.doesNotMatch(withoutDate, /last signal/)
  assert.ok(widthOf(withoutDate) < widthOf(withDate))
  assert.ok(widthOf(withDate) <= 260)
})

test('renderBadge escapes XML special characters in the company name', () => {
  const svg = renderBadge({ companyName: `A&B <"Labs"> 'X'` })
  assert.match(svg, /A&amp;B &lt;&quot;Labs&quot;&gt; &apos;X&apos;/)
  assert.doesNotMatch(svg, /A&B/)
  assert.doesNotMatch(svg, /<"Labs">/)
})

test('buildBadgeFiles keys one svg per company slug', () => {
  const files = buildBadgeFiles([
    { slug: 'acme', name: 'Acme', latestSignalDate: '2026-12-03' },
    { slug: 'beta', name: 'Beta' },
  ])
  assert.deepEqual([...files.keys()], ['acme.svg', 'beta.svg'])
  assert.match(files.get('acme.svg'), /last signal 3 Dec 2026/)
  assert.doesNotMatch(files.get('beta.svg'), /last signal/)
})
