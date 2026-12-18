import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

export const SHARE_CARD_SIZE = { width: 1200, height: 630 }

const COLORS = {
  paper: '#f2e8d3',
  field: '#fbf6ea',
  ink: '#1e2b3c',
  ink2: '#4a5566',
  rule: 'rgba(30, 43, 60, 0.16)',
  tape: '#e6bd4f',
  stamp: '#a84d2c',
}

const MASCOT_PATH = join(process.cwd(), '../../../docs/assets/hermenaut.svg')

function mascotDataUri() {
  const svg = readFileSync(MASCOT_PATH)
  return `data:image/svg+xml;base64,${svg.toString('base64')}`
}

export interface ShareCardContent {
  eyebrow: string
  title: string
  subtitle?: string
  footnote?: string
}

function truncate(text: string, maxLength: number) {
  if (text.length <= maxLength) return text
  const cut = text.slice(0, maxLength - 1)
  const lastSpace = cut.lastIndexOf(' ')
  const wordCut = lastSpace > maxLength / 2 ? cut.slice(0, lastSpace) : cut
  return `${wordCut.replace(/[\s,.;:·-]+$/, '')}…`
}

function titleFontSize(title: string) {
  if (title.length <= 18) return 96
  if (title.length <= 32) return 76
  return 60
}

const TEXT_COLUMN_WIDTH = 680
const TEXT_BLOCK_HEIGHT = 320
const AVERAGE_GLYPH_WIDTH = 0.5
const TITLE_LINE_HEIGHT = 1.05
const SUBTITLE_FONT_SIZE = 34
const SUBTITLE_LINE_HEIGHT = 1.3
const TEXT_GAP = 28

function charactersPerLine(fontSize: number) {
  return Math.floor(TEXT_COLUMN_WIDTH / (fontSize * AVERAGE_GLYPH_WIDTH))
}

function estimateLineCount(text: string, fontSize: number) {
  const lineLength = charactersPerLine(fontSize)
  let lines = 1
  let current = 0
  for (const word of text.split(/\s+/)) {
    const next = current === 0 ? word.length : current + 1 + word.length
    if (next > lineLength && current > 0) {
      lines += 1
      current = word.length
    } else {
      current = next
    }
  }
  return lines
}

function subtitleMaxLength(title: string) {
  const fontSize = titleFontSize(title)
  const titleHeight =
    estimateLineCount(title, fontSize) * fontSize * TITLE_LINE_HEIGHT
  const subtitleLineHeight = SUBTITLE_FONT_SIZE * SUBTITLE_LINE_HEIGHT
  const remaining = TEXT_BLOCK_HEIGHT - titleHeight - TEXT_GAP
  const lines = Math.max(1, Math.floor(remaining / subtitleLineHeight))
  return lines * (charactersPerLine(SUBTITLE_FONT_SIZE) - 4)
}

function Eyebrow({ text }: { text: string }) {
  return (
    <div
      style={{
        display: 'flex',
        alignSelf: 'flex-start',
        backgroundColor: COLORS.tape,
        color: COLORS.ink,
        fontSize: 26,
        letterSpacing: '0.08em',
        padding: '8px 20px',
        transform: 'rotate(-1.5deg)',
      }}
    >
      {text.toUpperCase()}
    </div>
  )
}

function CardText({ content }: { content: ShareCardContent }) {
  const title = truncate(content.title, 60)
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        flex: 1,
        gap: TEXT_GAP,
        paddingRight: 40,
        overflow: 'hidden',
      }}
    >
      <Eyebrow text={content.eyebrow} />
      <div
        style={{
          display: 'flex',
          fontSize: titleFontSize(title),
          lineHeight: TITLE_LINE_HEIGHT,
          letterSpacing: '-0.02em',
          color: COLORS.ink,
        }}
      >
        {title}
      </div>
      {content.subtitle ? (
        <div
          style={{
            display: 'flex',
            fontSize: SUBTITLE_FONT_SIZE,
            lineHeight: SUBTITLE_LINE_HEIGHT,
            color: COLORS.ink2,
          }}
        >
          {truncate(content.subtitle, subtitleMaxLength(title))}
        </div>
      ) : null}
    </div>
  )
}

function Mascot() {
  return (
    <div
      style={{
        display: 'flex',
        width: 260,
        height: 260,
        flexShrink: 0,
        backgroundImage: `url(${mascotDataUri()})`,
        backgroundSize: '260px 260px',
      }}
    />
  )
}

function CardFooter({ footnote }: { footnote?: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderTop: `2px solid ${COLORS.rule}`,
        paddingTop: 24,
        fontSize: 26,
        color: COLORS.ink2,
      }}
    >
      <div style={{ display: 'flex', color: COLORS.ink }}>
        hermenaut · labs.nusx.edu.sg/hermenaut
      </div>
      {footnote ? (
        <div style={{ display: 'flex', color: COLORS.stamp }}>
          {truncate(footnote, 60)}
        </div>
      ) : null}
    </div>
  )
}

export function renderShareCard(content: ShareCardContent) {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          backgroundColor: COLORS.paper,
          padding: 36,
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            flex: 1,
            backgroundColor: COLORS.field,
            padding: '56px 64px 40px',
            boxShadow: '0 6px 18px rgba(30, 43, 60, 0.18)',
          }}
        >
          <div
            style={{
              display: 'flex',
              flex: 1,
              alignItems: 'flex-start',
              overflow: 'hidden',
              paddingBottom: 24,
            }}
          >
            <CardText content={content} />
            <Mascot />
          </div>
          <CardFooter footnote={content.footnote} />
        </div>
      </div>
    ),
    SHARE_CARD_SIZE,
  )
}
