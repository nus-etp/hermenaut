import type { SignalType } from './data'

export const REPOSITORY_URL = 'https://github.com/nus-etp/hermenaut'

export const SITE_URL = 'https://labs.nusx.edu.sg/hermenaut'

export const WATCHLIST_FEED = {
  rss: `${SITE_URL}/feeds/watchlist.xml`,
  json: `${SITE_URL}/feeds/watchlist.json`,
}

export function companyFeed(slug: string) {
  return {
    rss: `${SITE_URL}/feeds/c/${slug}.xml`,
    json: `${SITE_URL}/feeds/c/${slug}.json`,
  }
}

export const QUIET_SIGNAL_TYPES: SignalType[] = ['Hiring', 'Release']

export function isQuietSignalType(type: SignalType): boolean {
  return QUIET_SIGNAL_TYPES.includes(type)
}
