import Link from 'next/link'
import { format, parseISO } from 'date-fns'

import type { WeeklyNotableGroup, WeeklySignal } from '~/lib/data'
import { EditionSignalTape } from './edition-signal-tape'
import { editionHref } from './edition-strip'
import { Tape } from './tape'

function sourceOf(signal: WeeklySignal) {
  if (signal.sourceLabel) return signal.sourceLabel
  if (!signal.url) return undefined
  try {
    return new URL(signal.url).hostname.replace(/^www\./, '')
  } catch {
    return undefined
  }
}

function SignalCompany({ signal }: { signal: WeeklySignal }) {
  const className =
    'text-ink inline-flex min-h-11 items-center font-bold hover:underline sm:min-h-0'
  if (!signal.slug) return <span className={className}>{signal.name}</span>
  return (
    <Link href={`/c/${signal.slug}/`} className={className}>
      {signal.name}
    </Link>
  )
}

function SignalHeadline({ signal }: { signal: WeeklySignal }) {
  if (!signal.url) return <>{signal.headline}</>
  return (
    <a
      href={signal.url}
      target="_blank"
      rel="noreferrer"
      className="text-ink decoration-rule-strong hover:decoration-ink py-1 underline"
    >
      {signal.headline}
    </a>
  )
}

function SignalLine({ signal }: { signal: WeeklySignal }) {
  const source = sourceOf(signal)
  return (
    <li className="border-rule grid items-start gap-x-5 gap-y-0.5 border-b py-2 sm:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[15rem_minmax(0,1fr)_14rem]">
      <SignalCompany signal={signal} />
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <SignalHeadline signal={signal} />
      </span>
      <span className="text-ink-3 min-w-0 truncate text-[0.8125rem] sm:col-start-2 lg:col-start-3 lg:pt-0.5">
        {source && <>{source} · </>}
        <Link
          href={editionHref(signal.date)}
          className="text-ink-2 hover:text-link underline"
        >
          {format(parseISO(signal.date), 'EEE d MMM')}
        </Link>
      </span>
    </li>
  )
}

function NotableGroup({ group }: { group: WeeklyNotableGroup }) {
  return (
    <section aria-label={`${group.type} signals`}>
      <h3 className="border-ink border-b-[1.5px] pb-1">
        <EditionSignalTape type={group.type} />
      </h3>
      <ul>
        {group.signals.map((signal) => (
          <SignalLine
            key={`${signal.slug ?? signal.name}-${signal.url ?? signal.headline}`}
            signal={signal}
          />
        ))}
      </ul>
    </section>
  )
}

export function WeeklySignals({ groups }: { groups: WeeklyNotableGroup[] }) {
  return (
    <section aria-labelledby="notable-signals" className="flex flex-col gap-2">
      <div className="flex min-h-[30px] flex-wrap items-center gap-x-3.5 gap-y-1">
        <h2 id="notable-signals" className="m-0 text-base font-normal">
          <Tape>Notable signals</Tape>
        </h2>
        <p className="text-ink-2 text-[0.8125rem]">
          Up to five per type, oldest first · each headline opens its source ·
          hiring signals stay in the daily editions
        </p>
      </div>
      {groups.length > 0 ? (
        <div className="flex flex-col gap-5">
          {groups.map((group) => (
            <NotableGroup key={group.type} group={group} />
          ))}
        </div>
      ) : (
        <p className="border-rule text-ink-2 border-y py-3 text-sm">
          Only hiring signals this week.
        </p>
      )}
    </section>
  )
}
