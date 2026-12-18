import type { Metadata } from 'next'
import Link from 'next/link'

import type { Week } from '~/lib/data'
import { cx } from '~/lib/cn'
import { allWeeks, latestWeek } from '~/lib/data'
import { EditionSignalTape } from '../_components/edition-signal-tape'
import { sheetHeadClassName } from '../_components/sheet-table'
import { Tape } from '../_components/tape'
import {
  plural,
  weekHref,
  WeeklyStrip,
  weekTypeCounts,
} from '../_components/weekly-strip'

export const metadata: Metadata = {
  title: 'Weekly · Southeast Asia climate & deep-tech movers · hermenaut',
  description:
    'A weekly roundup of the hermenaut watchlist: which Southeast Asia climate and deep-tech companies moved, the top movers and the notable sourced signals.',
}

const TOP_MOVER_COUNT = 3

const cellClassName = 'px-2.5 py-0.5 align-middle max-sm:p-0'

function WeekRow({ week, isLatest }: { week: Week; isLatest: boolean }) {
  const topMovers = week.topMovers.slice(0, TOP_MOVER_COUNT)
  const remaining = week.companiesMoved - topMovers.length

  return (
    <tr
      className={cx(
        'border-rule border-b max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:px-3 max-sm:pt-0.5 max-sm:pb-2.5',
        isLatest && 'wash',
      )}
    >
      <th
        scope="row"
        className={cx(
          cellClassName,
          'text-left font-normal max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-3',
        )}
      >
        <Link
          href={weekHref(week.key)}
          className="text-ink inline-flex min-h-11 items-center gap-2.5 hover:underline"
        >
          <span className="font-hand pt-1 text-lg leading-none whitespace-nowrap">
            {week.label}
          </span>
          {isLatest && <Tape variant="blue">Latest</Tape>}
        </Link>
        <span className="text-ink-2 text-[0.8125rem] sm:hidden">
          <b className="text-ink font-semibold">{week.companiesMoved} moved</b>{' '}
          · {plural(week.signalCount, 'signal')}
        </span>
      </th>
      <td
        className={cx(
          cellClassName,
          'text-ink text-right font-semibold max-sm:hidden',
        )}
      >
        {week.companiesMoved}
      </td>
      <td className={cx(cellClassName, 'text-ink text-right max-sm:hidden')}>
        {week.signalCount}
      </td>
      <td className={cellClassName}>
        <ul
          aria-label="Signals by type"
          className="flex flex-wrap gap-x-1.5 gap-y-1"
        >
          {weekTypeCounts(week.signalTypeCounts).map(({ type, count }) => (
            <li key={type}>
              <EditionSignalTape type={type} count={count} size="sm" />
            </li>
          ))}
        </ul>
      </td>
      <td className={cx(cellClassName, 'text-ink-2 text-sm')}>
        {topMovers.map((mover) => mover.name).join(' · ')}
        {remaining > 0 && (
          <span className="text-ink-3"> · +{remaining} more</span>
        )}
      </td>
    </tr>
  )
}

function WeeksTable({
  weeks,
  latestKey,
}: {
  weeks: Week[]
  latestKey?: string
}) {
  return (
    <table className="w-full border-collapse">
      <thead className="max-sm:sr-only">
        <tr>
          <th scope="col" className={cx(sheetHeadClassName, 'w-[17rem]')}>
            Week
          </th>
          <th scope="col" className={cx(sheetHeadClassName, 'w-24 text-right')}>
            Moved
          </th>
          <th scope="col" className={cx(sheetHeadClassName, 'w-20 text-right')}>
            Signals
          </th>
          <th scope="col" className={cx(sheetHeadClassName, 'w-[34%]')}>
            Signal mix
          </th>
          <th scope="col" className={sheetHeadClassName}>
            Top movers
          </th>
        </tr>
      </thead>
      <tbody className="max-sm:block">
        {weeks.map((week) => (
          <WeekRow
            key={week.key}
            week={week}
            isLatest={week.key === latestKey}
          />
        ))}
      </tbody>
    </table>
  )
}

export default function WeeklyIndexPage() {
  const weeks = allWeeks()
  const latest = latestWeek()

  return (
    <div className="flex flex-col gap-6 pb-8">
      {latest && <WeeklyStrip week={latest} linkToFull />}

      <section aria-labelledby="all-weeks" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <h1
            id="all-weeks"
            className="text-ink text-2xl leading-tight font-bold"
          >
            Weekly roundups
          </h1>
          <p className="text-ink-2 text-[0.8125rem]">
            {plural(weeks.length, 'week')} · Monday to Sunday · newest first ·
            weeks with no signals publish no roundup
          </p>
        </div>
        {weeks.length > 0 ? (
          <WeeksTable weeks={weeks} latestKey={latest?.key} />
        ) : (
          <p className="border-rule text-ink-2 border-y py-3 text-sm">
            No weekly roundup has been published yet.
          </p>
        )}
      </section>
    </div>
  )
}
