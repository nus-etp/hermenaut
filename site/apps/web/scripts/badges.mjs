import { escapeXml } from './feeds.mjs'

export const BADGE_HEIGHT = 28

const CHARACTER_WIDTH = 5.2
const SEGMENT_PADDING = 7
const TRACKED_LABEL = 'tracked by hermenaut'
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
const INK = '#1e2b3c'
const FIELD = '#fbf6ea'
const PAPER = '#f2e8d3'
const FONT_FAMILY = "'Source Sans 3','Segoe UI',Verdana,system-ui,sans-serif"

export function formatSignalDate(isoDate) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate ?? ''))
  if (!match) return undefined
  const [, year, month, day] = match
  const monthName = MONTHS[Number(month) - 1]
  if (!monthName) return undefined
  return `${Number(day)} ${monthName} ${year}`
}

function textWidth(text) {
  return Math.round(text.length * CHARACTER_WIDTH)
}

function segmentWidth(text) {
  return textWidth(text) + SEGMENT_PADDING * 2
}

function segmentText(text, x, color, weight) {
  return `<text x="${x}" y="18" fill="${color}" font-weight="${weight}" textLength="${textWidth(text)}" lengthAdjust="spacingAndGlyphs">${escapeXml(text)}</text>`
}

function badgeLabel(companyName, signalText) {
  const base = `${companyName} is tracked by hermenaut`
  return signalText ? `${base}, ${signalText}` : base
}

export function renderBadge({ companyName, latestSignalDate }) {
  const signalDate = formatSignalDate(latestSignalDate)
  const signalText = signalDate ? `last signal ${signalDate}` : undefined
  const leftWidth = segmentWidth(TRACKED_LABEL)
  const rightWidth = signalText ? segmentWidth(signalText) : 0
  const width = leftWidth + rightWidth
  const label = escapeXml(badgeLabel(companyName, signalText))
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${BADGE_HEIGHT}" viewBox="0 0 ${width} ${BADGE_HEIGHT}" role="img" aria-label="${label}">`,
    `<title>${label}</title>`,
    `<rect x="0.75" y="0.75" width="${width - 1.5}" height="${BADGE_HEIGHT - 1.5}" rx="2" fill="${PAPER}" stroke="${INK}" stroke-width="1.5"/>`,
    `<rect x="0" y="0" width="${leftWidth}" height="${BADGE_HEIGHT}" rx="2" fill="${INK}"/>`,
    `<g font-family="${FONT_FAMILY}" font-size="10.5">`,
    segmentText(TRACKED_LABEL, SEGMENT_PADDING, FIELD, 700),
    signalText
      ? segmentText(signalText, leftWidth + SEGMENT_PADDING, INK, 600)
      : '',
    '</g>',
    '</svg>',
  ]
  return parts.join('')
}

export function buildBadgeFiles(companies) {
  const files = new Map()
  for (const company of companies) {
    files.set(
      `${company.slug}.svg`,
      renderBadge({
        companyName: company.name,
        latestSignalDate: company.latestSignalDate,
      }),
    )
  }
  return files
}
