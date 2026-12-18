import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  buildWeeks,
  formatWeekRange,
  isoWeekKey,
  NOTABLE_PER_TYPE_LIMIT,
  weekBounds,
} from './weekly.mjs'

function item(headline, signalType, url = `https://news.example/${headline}`) {
  return { headline, signalType, sourceLabel: 'press', url }
}

function mover(slug, name, items) {
  return { slug, name, sector: 'Energy', items }
}

function edition(date, movers) {
  const signalTypeCounts = {}
  for (const entry of movers) {
    for (const signal of entry.items)
      signalTypeCounts[signal.signalType] =
        (signalTypeCounts[signal.signalType] ?? 0) + 1
  }
  return {
    date,
    companiesMoved: movers.length,
    signalCount: movers.reduce((total, entry) => total + entry.items.length, 0),
    signalTypeCounts,
    movers,
  }
}

const editions = [
  edition('2026-12-14', [
    mover('acme', 'Acme', [
      item('Acme hires CTO', 'Hiring'),
      item('Acme hires CFO', 'Hiring'),
    ]),
  ]),
  edition('2026-12-16', [
    mover('beta', 'Beta', [item('Beta raises seed', 'Funding')]),
    mover('acme', 'Acme', [item('Acme hires CTO', 'Hiring')]),
  ]),
  edition('2026-12-20', [
    mover('beta', 'Beta', [item('Beta raises seed', 'Funding')]),
    mover(undefined, 'Gamma Labs', [item('Gamma partners', 'Partnership')]),
  ]),
  edition('2026-12-07', [
    mover('acme', 'Acme', [item('Acme ships v2.0', 'Release')]),
  ]),
  edition('2026-11-30', []),
]

test('keys dates by ISO week, Monday to Sunday', () => {
  assert.equal(isoWeekKey('2026-12-14'), '2026-W51')
  assert.equal(isoWeekKey('2026-12-20'), '2026-W51')
  assert.equal(isoWeekKey('2026-12-21'), '2026-W52')
  assert.equal(isoWeekKey('2027-01-01'), '2026-W53')
  assert.equal(isoWeekKey('2024-12-30'), '2025-W01')
  assert.deepEqual(weekBounds('2026-12-17'), {
    start: '2026-12-14',
    end: '2026-12-20',
  })
})

test('formats week ranges across months and years', () => {
  assert.equal(formatWeekRange('2026-12-14', '2026-12-20'), '14–20 Dec 2026')
  assert.equal(
    formatWeekRange('2026-11-30', '2026-12-06'),
    '30 Nov – 6 Dec 2026',
  )
  assert.equal(
    formatWeekRange('2026-12-28', '2027-01-03'),
    '28 Dec 2026 – 3 Jan 2027',
  )
})

test('groups editions into weeks oldest first and skips empty weeks', () => {
  const weeks = buildWeeks(editions)
  assert.deepEqual(
    weeks.map((week) => [
      week.key,
      week.editionDates,
      week.prevKey,
      week.nextKey,
    ]),
    [
      ['2026-W50', ['2026-12-07'], undefined, '2026-W51'],
      [
        '2026-W51',
        ['2026-12-14', '2026-12-16', '2026-12-20'],
        '2026-W50',
        undefined,
      ],
    ],
  )
})

test('totals match the sum of the daily editions', () => {
  const week = buildWeeks(editions).at(-1)
  assert.equal(week.signalCount, 6)
  assert.equal(week.companiesMoved, 3)
  assert.deepEqual(week.signalTypeCounts, {
    Hiring: 3,
    Funding: 2,
    Partnership: 1,
  })
  assert.equal(week.label, '14–20 Dec 2026')
})

test('ranks material movers above busier quiet movers', () => {
  const week = buildWeeks(editions).at(-1)
  assert.deepEqual(
    week.topMovers.map((entry) => [
      entry.name,
      entry.materialCount,
      entry.signalCount,
      entry.daysMoved,
    ]),
    [
      ['Beta', 2, 2, 2],
      ['Gamma Labs', 1, 1, 1],
      ['Acme', 0, 3, 2],
    ],
  )
})

test('lists notable signals by type once each, without hiring', () => {
  const week = buildWeeks(editions).at(-1)
  assert.deepEqual(
    week.notable.map((group) => [
      group.type,
      group.signals.map((signal) => [signal.name, signal.date]),
    ]),
    [
      ['Funding', [['Beta', '2026-12-16']]],
      ['Partnership', [['Gamma Labs', '2026-12-20']]],
    ],
  )
})

test('caps notable signals per type', () => {
  const busy = edition(
    '2026-12-15',
    Array.from({ length: NOTABLE_PER_TYPE_LIMIT + 2 }, (_, index) =>
      mover(`co-${index}`, `Co ${index}`, [item(`Raise ${index}`, 'Funding')]),
    ),
  )
  const [week] = buildWeeks([busy])
  assert.equal(week.notable[0].signals.length, NOTABLE_PER_TYPE_LIMIT)
})

test('writes a summary sentence from real counts', () => {
  const week = buildWeeks(editions).at(-1)
  assert.equal(
    week.summary,
    '3 companies on the Southeast Asia climate and deep-tech watchlist moved in the week of 14–20 Dec 2026, with 6 sourced signals including 2 funding and 1 partnership signals.',
  )
  const [quiet] = buildWeeks([editions[3]])
  assert.equal(
    quiet.summary,
    '1 company on the Southeast Asia climate and deep-tech watchlist moved in the week of 7–13 Dec 2026, with 1 sourced signal including 1 release signal.',
  )
})
