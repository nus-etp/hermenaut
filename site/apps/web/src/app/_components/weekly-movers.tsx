import Link from 'next/link'

import type { WeeklyMover } from '~/lib/data'
import { cx } from '~/lib/cn'
import { EditionSignalTape } from './edition-signal-tape'
import { NoData } from './no-data'
import { sheetHeadClassName } from './sheet-table'
import { Tape } from './tape'
import { plural, weekTypeCounts } from './weekly-strip'

const rowClassName =
  'wash border-rule border-b max-sm:flex max-sm:flex-col max-sm:gap-1 max-sm:px-3 max-sm:py-2.5'

const cellClassName = 'px-2.5 py-2 align-top max-sm:p-0'

function MoverName({ mover }: { mover: WeeklyMover }) {
  const className =
    'text-ink inline-flex min-h-11 items-center font-bold hover:underline sm:min-h-0'
  if (!mover.slug) return <span className={className}>{mover.name}</span>
  return (
    <Link href={`/c/${mover.slug}/`} className={className}>
      {mover.name}
    </Link>
  )
}

function MoverRow({ mover, rank }: { mover: WeeklyMover; rank: number }) {
  return (
    <tr className={rowClassName}>
      <td
        className={cx(
          cellClassName,
          'text-ink-2 w-10 text-right font-semibold max-sm:hidden',
        )}
      >
        {rank}
      </td>
      <td className={cellClassName}>
        <MoverName mover={mover} />
        <div className="text-ink-2 text-[0.8125rem]">
          {mover.sector ?? <NoData label="unclassified" />}
        </div>
      </td>
      <td className={cellClassName}>
        <ul
          aria-label="Signals by type"
          className="flex flex-wrap gap-x-1.5 gap-y-1"
        >
          {weekTypeCounts(mover.signalTypeCounts).map(({ type, count }) => (
            <li key={type}>
              <EditionSignalTape type={type} count={count} size="sm" />
            </li>
          ))}
        </ul>
      </td>
      <td
        className={cx(
          cellClassName,
          'text-ink-2 text-right max-sm:text-left max-sm:text-[0.8125rem]',
        )}
      >
        <span className="text-ink font-semibold">
          {plural(mover.signalCount, 'signal')}
        </span>{' '}
        · {plural(mover.daysMoved, 'day')}
      </td>
    </tr>
  )
}

export function WeeklyMovers({ movers }: { movers: WeeklyMover[] }) {
  return (
    <section aria-labelledby="top-movers" className="flex flex-col gap-2">
      <div className="flex min-h-[30px] flex-wrap items-center gap-x-3.5 gap-y-1">
        <h2 id="top-movers" className="m-0 text-base font-normal">
          <Tape variant="blue">Top movers</Tape>
        </h2>
        <p className="text-ink-2 text-[0.8125rem]">
          Ranked by funding, partnership, patent, tender and filing signals,
          then by total signals · each name opens its living brief
        </p>
      </div>
      <table className="w-full border-collapse">
        <thead className="max-sm:sr-only">
          <tr>
            <th scope="col" className={cx(sheetHeadClassName, 'text-right')}>
              #
            </th>
            <th scope="col" className={cx(sheetHeadClassName, 'w-[18rem]')}>
              Company
            </th>
            <th scope="col" className={sheetHeadClassName}>
              Signal mix
            </th>
            <th scope="col" className={cx(sheetHeadClassName, 'text-right')}>
              This week
            </th>
          </tr>
        </thead>
        <tbody className="max-sm:block">
          {movers.map((mover, index) => (
            <MoverRow
              key={mover.slug ?? mover.name}
              mover={mover}
              rank={index + 1}
            />
          ))}
        </tbody>
      </table>
    </section>
  )
}
