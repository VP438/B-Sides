import type { Country } from '../src/story/types'

export const FIRST_YEAR = 1970
export const LAST_YEAR = 2025

/** Includes the year before FIRST_YEAR so runs that started in late December carry into January. */
const years = () => Array.from({ length: LAST_YEAR - FIRST_YEAR + 2 }, (_, i) => FIRST_YEAR - 1 + i)

/**
 * Wikipedia pages for each country. A page lists several candidate titles; the first that exists is used.
 * `year` is the page's year where the dates in its tables may leave the year out.
 */
export type PageSource = { titles: string[]; year?: number }

export const SOURCES: Record<Country, () => PageSource[]> = {
  UK: () => ['1970s', '1980s', '1990s', '2000s', '2010s', '2020s']
    .map((d) => ({ titles: [`List of UK Singles Chart number ones of the ${d}`] })),
  US: () => years().map((y) => ({ year: y, titles: [`List of Billboard Hot 100 number ones of ${y}`, `List of Billboard Hot 100 number-one singles of ${y}`] })),
  IE: () => years().map((y) => ({ year: y, titles: [`List of number-one singles of ${y} (Ireland)`] })),
  AU: () => years().map((y) => ({ year: y, titles: [`List of number-one singles of ${y} (Australia)`] })),
  CA: () => years().map((y) => ({
    year: y,
    titles: [`List of Canadian Hot 100 number-one singles of ${y}`, `List of number-one singles of ${y} (Canada)`, `List of RPM number-one singles of ${y}`],
  })),
}

export const PAGE_URL = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`
