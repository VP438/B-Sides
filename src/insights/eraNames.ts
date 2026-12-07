import type { Country } from '../story/types'

/** Era names keyed by decade, with optional per-country overrides. Index = age band (10–12, 13–15, 16–18, 19–21). */
const byDecade: Record<number, string[]> = {
  1970: ['The flares years', 'The disco years', 'The record-shop years', 'The first-flat years'],
  1980: ['The Walkman years', 'The mixtape years', 'The big-hair years', 'The first-flat years'],
  1990: ['The Tamagotchi years', 'The CD-single years', 'The Discman years', 'The first-flat years'],
  2000: ['The ringtone years', 'The MSN years', 'The iPod years', 'The first-flat years'],
  2010: ['The YouTube years', 'The Snapchat years', 'The playlist years', 'The first-flat years'],
  2020: ['The TikTok years', 'The lockdown years', 'The group-chat years', 'The first-flat years'],
}

const overrides: Partial<Record<Country, Record<number, string[]>>> = {
  UK: { 2000: ['The ringtone years', 'The MSN years', 'The Bebo years', 'The first-flat years'] },
  IE: { 2000: ['The ringtone years', 'The MSN years', 'The Bebo years', 'The first-flat years'] },
  US: { 2000: ['The ringtone years', 'The AIM years', 'The MySpace years', 'The first-apartment years'] },
  CA: { 2000: ['The ringtone years', 'The MSN years', 'The MySpace years', 'The first-apartment years'] },
  AU: { 2000: ['The ringtone years', 'The MSN years', 'The MySpace years', 'The first-share-house years'] },
}

export const FALLBACK_ERA_NAMES = ['The early years', 'The teen years', 'The late teens', 'The first-flat years']

/** Name for age band `band` (0–3) whose middle year falls in `year`. */
export function eraName(country: Country, year: number, band: number): string {
  const decade = Math.floor(year / 10) * 10
  return overrides[country]?.[decade]?.[band] ?? byDecade[decade]?.[band] ?? FALLBACK_ERA_NAMES[band]
}
