import type { Company } from '~/lib/data'
import { SITE_URL } from '~/lib/site'
import { BriefSideHeading } from './brief-side'
import { CopyButton } from './copy-button'

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? '/hermenaut'
const BADGE_ALT = 'Tracked by hermenaut'

const linkClassName =
  'text-link hover:text-ink inline-flex min-h-11 items-center font-semibold underline underline-offset-[0.2em] lg:min-h-0'
const actionClassName = `${linkClassName} cursor-pointer`

function companyPageUrl(slug: string) {
  return `${SITE_URL}/c/${slug}/`
}

function badgeUrl(slug: string) {
  return `${SITE_URL}/badges/${slug}.svg`
}

function shareText(company: Company) {
  return `${company.name}'s living brief on hermenaut`
}

function linkedInShareUrl(pageUrl: string) {
  return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(pageUrl)}`
}

function xIntentUrl(pageUrl: string, text: string) {
  return `https://x.com/intent/tweet?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(text)}`
}

function embedSnippet(pageUrl: string, imageUrl: string) {
  return `<a href="${pageUrl}"><img src="${imageUrl}" alt="${BADGE_ALT}"></a>`
}

export function ShareEmbed({ company }: { company: Company }) {
  const pageUrl = companyPageUrl(company.slug)
  const snippet = embedSnippet(pageUrl, badgeUrl(company.slug))

  return (
    <section aria-labelledby="brief-share">
      <BriefSideHeading id="brief-share">Share &amp; embed</BriefSideHeading>
      <p className="border-rule text-ink-2 flex flex-wrap items-center gap-x-3 border-b py-2 text-[14px]">
        <span>Share</span>
        <a
          href={linkedInShareUrl(pageUrl)}
          target="_blank"
          rel="noreferrer noopener"
          className={linkClassName}
        >
          LinkedIn
        </a>
        <a
          href={xIntentUrl(pageUrl, shareText(company))}
          target="_blank"
          rel="noreferrer noopener"
          className={linkClassName}
        >
          X
        </a>
        <CopyButton
          text={pageUrl}
          label="Copy link"
          className={actionClassName}
        />
      </p>
      <div className="border-rule flex flex-col gap-2 border-b py-2.5 text-[14px]">
        <span className="text-ink-2">Embed badge on your site</span>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${BASE_PATH}/badges/${company.slug}.svg`}
          alt={BADGE_ALT}
          height={28}
          className="block h-7 w-auto self-start"
        />
        <code className="bg-paper-deep text-ink block rounded-sm px-2 py-1.5 font-mono text-[12px] leading-snug break-all">
          {snippet}
        </code>
        <CopyButton
          text={snippet}
          label="Copy embed code"
          className={`${actionClassName} self-start`}
        />
      </div>
    </section>
  )
}
