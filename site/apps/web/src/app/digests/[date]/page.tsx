import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { format, parseISO } from 'date-fns'

import { allEditions, getEdition, SIGNAL_TYPES } from '~/lib/data'
import { absoluteUrl, digestShareImage } from '~/lib/share'
import { EditionMovers } from '../../_components/edition-movers'
import { EditionStrip } from '../../_components/edition-strip'
import { editionJsonLd, JsonLd } from '../../_components/json-ld'

interface Params {
  params: Promise<{ date: string }>
}

export function generateStaticParams() {
  return allEditions().map((edition) => ({ date: edition.date }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { date } = await params
  const edition = getEdition(date)
  if (!edition) return { title: 'Edition not found · hermenaut' }
  const readableDate = format(parseISO(edition.date), 'd MMM yyyy')
  const title = `Edition · ${readableDate} · hermenaut`
  const description = `${movedPhrase(edition.companiesMoved)} on ${readableDate}, with ${signalPhrase(edition.signalCount)}.`
  const image = digestShareImage(edition.date)
  return {
    title,
    description,
    openGraph: {
      type: 'article',
      title,
      description,
      url: absoluteUrl(`/digests/${edition.date}/`),
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
  }
}

function movedPhrase(count: number) {
  return count === 1
    ? '1 watchlist company moved'
    : `${count} watchlist companies moved`
}

function signalPhrase(count: number) {
  return count === 1 ? '1 sourced signal' : `${count} sourced signals`
}

export default async function EditionPage({ params }: Params) {
  const { date } = await params
  const edition = getEdition(date)
  if (!edition) notFound()

  return (
    <article className="flex flex-col gap-5 pb-8">
      <JsonLd data={editionJsonLd(edition)} />
      <EditionStrip edition={edition} titleAs="h1" />
      <EditionMovers movers={edition.movers} signalOrder={SIGNAL_TYPES} />
    </article>
  )
}
