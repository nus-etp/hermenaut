import Link from 'next/link'
import { BiLeftArrowAlt, BiRightArrowAlt } from 'react-icons/bi'

import type { SignalType, Week } from '~/lib/data'
import { cx } from '~/lib/cn'
import { SIGNAL_TYPES } from '~/lib/data'
import { EditionSignalTape } from './edition-signal-tape'
import { Tape } from './tape'

interface WeeklyStripProps {
  week: Week
  titleAs?: 'h1' | 'h2' | 'p'
  linkToFull?: boolean
  className?: string
}

const stripClassName =
  'border-rule from-tape-mustard/12 -mx-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-b bg-linear-to-b to-transparent px-4 py-3 sm:-mx-8 sm:min-h-16 sm:px-8 sm:py-2'

const pagerLinkClassName =
  'text-ink hover:text-link inline-flex min-h-11 items-center gap-1 font-semibold hover:underline sm:min-h-8'

export function weekHref(key: string) {
  return `/weekly/${key}/`
}

export function plural(
  count: number,
  singular: string,
  pluralForm = `${singular}s`,
) {
  return `${count} ${count === 1 ? singular : pluralForm}`
}

export function weekTypeCounts(
  counts: Partial<Record<SignalType, number>>,
): { type: SignalType; count: number }[] {
  return SIGNAL_TYPES.flatMap((type) => {
    const count = counts[type]
    return count ? [{ type, count }] : []
  })
}

export function WeeklyStrip({
  week,
  titleAs: Title = 'p',
  linkToFull = false,
  className,
}: WeeklyStripProps) {
  const typeCounts = weekTypeCounts(week.signalTypeCounts)

  return (
    <header className={cx(stripClassName, className)}>
      <Title className="m-0 flex flex-wrap items-center gap-x-3 gap-y-1 text-base font-normal">
        <Tape>Weekly</Tape>
        <span className="font-hand pt-1.5 text-[1.875rem] leading-none">
          Week of {week.label}
        </span>
      </Title>
      <p className="text-ink-2 text-[15px]">
        <b className="text-ink font-semibold">
          {plural(week.companiesMoved, 'company', 'companies')} moved
        </b>
        {' · '}
        {plural(week.signalCount, 'signal')}
        {' · '}
        {plural(week.editionDates.length, 'daily edition')}
      </p>
      {typeCounts.length > 0 && (
        <ul
          aria-label="Signals by type"
          className="flex flex-wrap gap-x-2 gap-y-1.5"
        >
          {typeCounts.map(({ type, count }) => (
            <li key={type}>
              <EditionSignalTape type={type} count={count} size="sm" />
            </li>
          ))}
        </ul>
      )}
      <nav
        aria-label="Weeks"
        className="text-ink-2 flex w-full flex-wrap items-center gap-x-5 text-sm sm:ml-auto sm:w-auto"
      >
        {linkToFull ? (
          <Link
            href={weekHref(week.key)}
            className={cx(pagerLinkClassName, 'text-link underline')}
          >
            Read the weekly roundup
            <BiRightArrowAlt aria-hidden className="h-4 w-4" />
          </Link>
        ) : (
          <WeekPager week={week} />
        )}
      </nav>
    </header>
  )
}

function WeekPager({ week }: { week: Week }) {
  return (
    <>
      {week.prevKey ? (
        <Link href={weekHref(week.prevKey)} className={pagerLinkClassName}>
          <BiLeftArrowAlt aria-hidden className="h-4 w-4" />
          Previous week
        </Link>
      ) : (
        <span>First week</span>
      )}
      {week.nextKey ? (
        <Link href={weekHref(week.nextKey)} className={pagerLinkClassName}>
          Next week
          <BiRightArrowAlt aria-hidden className="h-4 w-4" />
        </Link>
      ) : (
        <span>Latest week</span>
      )}
      <Link href="/weekly/" className={pagerLinkClassName}>
        All weeks
      </Link>
    </>
  )
}
