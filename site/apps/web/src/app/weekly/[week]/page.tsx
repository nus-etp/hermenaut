import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { format, parseISO } from 'date-fns'

import { allWeeks, getWeek } from '~/lib/data'
import { editionHref } from '../../_components/edition-strip'
import { Tape } from '../../_components/tape'
import { WeeklyMovers } from '../../_components/weekly-movers'
import { WeeklySignals } from '../../_components/weekly-signals'
import { WeeklyStrip } from '../../_components/weekly-strip'

interface Params {
  params: Promise<{ week: string }>
}

export function generateStaticParams() {
  return allWeeks().map((week) => ({ week: week.key }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { week: key } = await params
  const week = getWeek(key)
  if (!week) return { title: 'Week not found · hermenaut' }
  return {
    title: `Week of ${week.label} · Southeast Asia climate & deep-tech movers · hermenaut`,
    description: week.summary,
  }
}

function DailyEditions({ dates }: { dates: string[] }) {
  return (
    <section aria-labelledby="daily-editions" className="flex flex-col gap-2">
      <div className="flex min-h-[30px] flex-wrap items-center gap-x-3.5 gap-y-1">
        <h2 id="daily-editions" className="m-0 text-base font-normal">
          <Tape>Daily editions</Tape>
        </h2>
        <p className="text-ink-2 text-[0.8125rem]">
          Every signal this week, day by day
        </p>
      </div>
      <ul className="border-rule flex flex-wrap gap-x-5 border-y py-1">
        {dates.map((date) => (
          <li key={date}>
            <Link
              href={editionHref(date)}
              className="text-link hover:text-ink inline-flex min-h-11 items-center text-sm font-semibold underline sm:min-h-8"
            >
              {format(parseISO(date), 'EEE d MMM')}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default async function WeekPage({ params }: Params) {
  const { week: key } = await params
  const week = getWeek(key)
  if (!week) notFound()

  return (
    <article className="flex flex-col gap-6 pb-8">
      <WeeklyStrip week={week} titleAs="h1" />
      <p className="text-ink max-w-[68ch] text-[1.0625rem] leading-[1.65]">
        {week.summary}
      </p>
      <WeeklyMovers movers={week.topMovers} />
      <WeeklySignals groups={week.notable} />
      <DailyEditions dates={week.editionDates} />
    </article>
  )
}
