import { renderShareCard } from '~/lib/share-card'

export const dynamic = 'force-static'

export function GET() {
  return renderShareCard({
    eyebrow: 'Daily market sheet',
    title: 'hermenaut',
    subtitle:
      'Southeast Asian climate and deep-tech companies, kept current every day by an autonomous agent.',
    footnote: 'Living briefs · daily digests · metrics',
  })
}
