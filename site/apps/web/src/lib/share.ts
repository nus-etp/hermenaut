import type { Company } from './data'
import { SITE_URL } from './site'

const CARD_EXTENSION = '.png'

export const DEFAULT_SHARE_IMAGE = {
  url: absoluteUrl('/og/default.png'),
  width: 1200,
  height: 630,
  alt: 'hermenaut: a daily market sheet of Southeast Asian climate and deep-tech companies',
}

export function absoluteUrl(path: string) {
  return `${SITE_URL}${path}`
}

export function cardFile(key: string) {
  return `${key}${CARD_EXTENSION}`
}

export function cardKey(file: string) {
  return file.endsWith(CARD_EXTENSION)
    ? file.slice(0, -CARD_EXTENSION.length)
    : file
}

export function companyShareImage(company: Company) {
  if (company.hasInfographic) {
    return absoluteUrl(`/briefs/${company.slug}/infographic.png`)
  }
  return absoluteUrl(`/og/c/${cardFile(company.slug)}`)
}

export function digestShareImage(date: string) {
  return absoluteUrl(`/og/digests/${cardFile(date)}`)
}
