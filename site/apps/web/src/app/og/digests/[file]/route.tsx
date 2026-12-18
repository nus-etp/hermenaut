import { format, parseISO } from 'date-fns'

import type { Edition } from '~/lib/data'
import { allEditions, getEdition } from '~/lib/data'
import { cardFile, cardKey } from '~/lib/share'
import { renderShareCard } from '~/lib/share-card'

export const dynamic = 'force-static'
export const dynamicParams = false

const TOP_MOVER_COUNT = 3

export function generateStaticParams() {
  return allEditions().map((edition) => ({ file: cardFile(edition.date) }))
}

function pluralize(count: number, singular: string, plural: string) {
  return `${count} ${count === 1 ? singular : plural}`
}

function topMoverNames(edition: Edition) {
  const names = edition.movers.slice(0, TOP_MOVER_COUNT).map((m) => m.name)
  const remaining = edition.companiesMoved - names.length
  if (remaining > 0) names.push(`+${remaining} more`)
  return names.join(', ')
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params
  const edition = getEdition(cardKey(file))
  if (!edition) return new Response('Not found', { status: 404 })
  return renderShareCard({
    eyebrow: `Daily digest · ${format(parseISO(edition.date), 'd MMM yyyy')}`,
    title: pluralize(
      edition.companiesMoved,
      'company moved',
      'companies moved',
    ),
    subtitle: topMoverNames(edition),
    footnote: pluralize(edition.signalCount, 'signal', 'signals'),
  })
}
