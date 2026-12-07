import type { Country } from '../story/types'

/**
 * One run at number 1: consecutive chart weeks of the same song.
 * `weekStart` is the Sunday that starts the run's first chart week (ISO date).
 * A song that drops and returns to number 1 has a second run.
 */
export type ChartRun = {
  weekStart: string
  weeksAtNumber1: number
  title: string
  artist: string
}

export type ChartFile = {
  country: Country
  source: string
  generatedAt: string
  runs: ChartRun[]
}

export type ChartData = Partial<Record<Country, ChartRun[]>>

export const COUNTRIES: Country[] = ['UK', 'IE', 'US', 'CA', 'AU']

export const COUNTRY_NAMES: Record<Country, string> = {
  UK: 'UK', IE: 'Irish', US: 'US', CA: 'Canadian', AU: 'Australian',
}

export async function loadCountry(country: Country): Promise<ChartRun[]> {
  const res = await fetch(`/data/charts/${country.toLowerCase()}.json`)
  if (!res.ok) throw new Error(`No chart data for ${country}`)
  const file = (await res.json()) as ChartFile
  return file.runs
}
