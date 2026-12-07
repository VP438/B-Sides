/** Prints the weeks each country's chart file is missing between 1970 and 2025, as date ranges. */
import { readFileSync } from 'node:fs'
import type { ChartFile } from '../src/data/charts'

const WEEK = 7 * 86_400_000
const first = Date.UTC(1969, 11, 28), last = Date.UTC(2025, 11, 28)
for (const c of process.argv.slice(2).length ? process.argv.slice(2) : ['uk', 'ie', 'us', 'ca', 'au']) {
  const file = JSON.parse(readFileSync(`public/data/charts/${c.toLowerCase()}.json`, 'utf8')) as ChartFile
  const have = new Set<number>()
  for (const r of file.runs) for (let i = 0; i < r.weeksAtNumber1; i++) have.add(Date.parse(`${r.weekStart}T00:00:00Z`) + i * WEEK)
  const gaps: string[] = []
  let start: number | undefined
  for (let t = first; t <= last + WEEK; t += WEEK) {
    if (!have.has(t) && t <= last) start ??= t
    else if (start !== undefined) {
      const n = (t - start) / WEEK
      gaps.push(`${new Date(start).toISOString().slice(0, 10)}${n > 1 ? ` (+${n - 1})` : ''}`)
      start = undefined
    }
  }
  console.log(`${c.toUpperCase()}: ${have.size} weeks, ${gaps.length} gaps${gaps.length ? ': ' + gaps.slice(0, 14).join(', ') : ''}${gaps.length > 14 ? ' …' : ''}`)
}
