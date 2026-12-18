export const MATERIAL_SIGNAL_TYPES = [
  'Funding',
  'Partnership',
  'Patent',
  'Tender',
  'Filing',
]
export const NOTABLE_SIGNAL_TYPES = [
  ...MATERIAL_SIGNAL_TYPES,
  'Release',
  'Case study',
  'News',
]
export const TOP_MOVER_LIMIT = 10
export const NOTABLE_PER_TYPE_LIMIT = 5

const DAY_MS = 24 * 60 * 60 * 1000
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
const SUMMARY_TYPE_LIMIT = 3

function parseDay(date) {
  return new Date(`${date}T00:00:00Z`)
}

function formatDay(time) {
  return new Date(time).toISOString().slice(0, 10)
}

function mondayOf(date) {
  const day = parseDay(date)
  const offset = (day.getUTCDay() + 6) % 7
  return day.getTime() - offset * DAY_MS
}

export function isoWeekKey(date) {
  const thursday = new Date(mondayOf(date) + 3 * DAY_MS)
  const year = thursday.getUTCFullYear()
  const firstDay = Date.UTC(year, 0, 1)
  const week = Math.floor((thursday.getTime() - firstDay) / DAY_MS / 7) + 1
  return `${year}-W${String(week).padStart(2, '0')}`
}

export function weekBounds(date) {
  const monday = mondayOf(date)
  return { start: formatDay(monday), end: formatDay(monday + 6 * DAY_MS) }
}

function dayParts(date) {
  const day = parseDay(date)
  return {
    day: day.getUTCDate(),
    month: MONTHS[day.getUTCMonth()],
    year: day.getUTCFullYear(),
  }
}

export function formatWeekRange(start, end) {
  const first = dayParts(start)
  const last = dayParts(end)
  const tail = `${last.day} ${last.month} ${last.year}`
  if (first.year !== last.year)
    return `${first.day} ${first.month} ${first.year} – ${tail}`
  if (first.month !== last.month) return `${first.day} ${first.month} – ${tail}`
  return `${first.day}–${tail}`
}

function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

function joinList(parts) {
  if (parts.length < 2) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

function typeMixPhrase(signalTypeCounts) {
  const listed = NOTABLE_SIGNAL_TYPES.filter(
    (type) => signalTypeCounts[type],
  ).slice(0, SUMMARY_TYPE_LIMIT)
  if (listed.length === 0) return ''
  const parts = listed.map(
    (type) => `${signalTypeCounts[type]} ${type.toLowerCase()}`,
  )
  const listedTotal = listed.reduce(
    (total, type) => total + signalTypeCounts[type],
    0,
  )
  return ` including ${joinList(parts)} ${listedTotal === 1 ? 'signal' : 'signals'}`
}

export function weekSummary(week) {
  const companies = plural(week.companiesMoved, 'company', 'companies')
  const signals = plural(week.signalCount, 'sourced signal')
  return `${companies} on the Southeast Asia climate and deep-tech watchlist moved in the week of ${week.label}, with ${signals}${typeMixPhrase(week.signalTypeCounts)}.`
}

function moverKey(mover) {
  return mover.slug ?? `name:${mover.name.toLowerCase()}`
}

function addCount(counts, key, amount = 1) {
  counts[key] = (counts[key] ?? 0) + amount
}

function emptyTally(mover) {
  return {
    slug: mover.slug,
    name: mover.name,
    sector: mover.sector,
    signalCount: 0,
    materialCount: 0,
    dates: [],
    signalTypeCounts: {},
  }
}

function tallyMover(tally, mover, date) {
  tally.signalCount += mover.items.length
  tally.dates.push(date)
  for (const item of mover.items) {
    addCount(tally.signalTypeCounts, item.signalType)
    if (MATERIAL_SIGNAL_TYPES.includes(item.signalType))
      tally.materialCount += 1
  }
}

function byMoverRank(a, b) {
  return (
    b.materialCount - a.materialCount ||
    b.signalCount - a.signalCount ||
    b.daysMoved - a.daysMoved ||
    a.name.localeCompare(b.name)
  )
}

function rankMovers(editions) {
  const tallies = new Map()
  for (const edition of editions) {
    for (const mover of edition.movers) {
      const key = moverKey(mover)
      const tally = tallies.get(key) ?? emptyTally(mover)
      tallies.set(key, tally)
      tallyMover(tally, mover, edition.date)
    }
  }
  return [...tallies.values()]
    .map(({ dates, ...tally }) => ({
      ...tally,
      daysMoved: new Set(dates).size,
    }))
    .sort(byMoverRank)
}

function signalIdentity(mover, item) {
  return `${moverKey(mover)}|${item.url ?? item.headline}`
}

function notableSignalsOfType(editions, type) {
  const seen = new Set()
  const signals = []
  for (const edition of editions) {
    for (const mover of edition.movers) {
      for (const item of mover.items) {
        if (item.signalType !== type) continue
        const id = signalIdentity(mover, item)
        if (seen.has(id)) continue
        seen.add(id)
        signals.push({
          slug: mover.slug,
          name: mover.name,
          date: edition.date,
          headline: item.headline,
          sourceLabel: item.sourceLabel,
          url: item.url,
        })
      }
    }
  }
  return signals.slice(0, NOTABLE_PER_TYPE_LIMIT)
}

function notableSignals(editions) {
  return NOTABLE_SIGNAL_TYPES.flatMap((type) => {
    const signals = notableSignalsOfType(editions, type)
    return signals.length > 0 ? [{ type, signals }] : []
  })
}

function sumTypeCounts(editions) {
  const counts = {}
  for (const edition of editions) {
    for (const [type, count] of Object.entries(edition.signalTypeCounts))
      addCount(counts, type, count)
  }
  return counts
}

function buildWeek(key, editions) {
  const { start, end } = weekBounds(editions[0].date)
  const movers = rankMovers(editions)
  const week = {
    key,
    start,
    end,
    label: formatWeekRange(start, end),
    editionDates: editions.map((edition) => edition.date),
    companiesMoved: movers.length,
    signalCount: editions.reduce(
      (total, edition) => total + edition.signalCount,
      0,
    ),
    signalTypeCounts: sumTypeCounts(editions),
    topMovers: movers.slice(0, TOP_MOVER_LIMIT),
    notable: notableSignals(editions),
  }
  return { ...week, summary: weekSummary(week) }
}

function groupEditionsByWeek(editions) {
  const groups = new Map()
  const oldestFirst = [...editions].sort((a, b) => a.date.localeCompare(b.date))
  for (const edition of oldestFirst) {
    if (edition.signalCount === 0) continue
    const key = isoWeekKey(edition.date)
    groups.set(key, [...(groups.get(key) ?? []), edition])
  }
  return groups
}

export function buildWeeks(editions) {
  const weeks = [...groupEditionsByWeek(editions)].map(([key, group]) =>
    buildWeek(key, group),
  )
  return weeks.map((week, index) => ({
    ...week,
    prevKey: weeks[index - 1]?.key,
    nextKey: weeks[index + 1]?.key,
  }))
}
