import { useState, type FormEvent } from 'react'
import type { Country } from '../story/types'
import { COUNTRIES } from '../data/charts'
import type { ChartsInput } from '../insights/charts'
import styles from './Screens.module.css'

const COUNTRY_LABELS: Record<Country, string> = { UK: 'UK', IE: 'Ireland', US: 'US', CA: 'Canada', AU: 'Australia' }
const MIN_YEAR = 1955
const MAX_YEAR = new Date().getFullYear() - 11

function CountryChips({ value, onChange, label }: { value: Country; onChange: (c: Country) => void; label: string }) {
  return (
    <fieldset className={styles.field}>
      <legend className="label">{label}</legend>
      <div className={styles.chips}>
        {COUNTRIES.map((c) => (
          <button key={c} type="button" className={styles.chip} aria-pressed={value === c} onClick={() => onChange(c)}>
            {COUNTRY_LABELS[c]}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

type Props = {
  initial?: ChartsInput
  busy?: boolean
  error?: string
  onBack: () => void
  onSubmit: (input: ChartsInput) => void
}

export function ChartsForm({ initial, busy, error, onBack, onSubmit }: Props) {
  const [year, setYear] = useState(initial ? String(initial.birthYear) : '')
  const [country, setCountry] = useState<Country>(initial?.country ?? 'UK')
  const [moved, setMoved] = useState(Boolean(initial?.moved))
  const [movedTo, setMovedTo] = useState<Country>(initial?.moved?.country ?? 'AU')
  const [atAge, setAtAge] = useState(initial?.moved ? String(initial.moved.atAge) : '')
  const [problem, setProblem] = useState<string>()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const birthYear = Number(year)
    if (!Number.isInteger(birthYear) || birthYear < MIN_YEAR || birthYear > MAX_YEAR) {
      return setProblem(`Enter a year between ${MIN_YEAR} and ${MAX_YEAR}.`)
    }
    let move: ChartsInput['moved']
    if (moved) {
      const age = Number(atAge)
      if (!Number.isInteger(age) || age < 1 || age > 60) return setProblem('Enter the age you moved, from 1 to 60.')
      if (movedTo === country) return setProblem('Pick a different country to the one you grew up in.')
      move = { country: movedTo, atAge: age }
    }
    setProblem(undefined)
    onSubmit({ birthYear, country, moved: move })
  }

  return (
    <div className={styles.formWrap}>
      <form className={styles.screen} onSubmit={submit} noValidate>
        <button type="button" className={styles.back} onClick={onBack}>← Back</button>
        <h1 className="display" style={{ fontSize: 64 }}>Dig through the charts</h1>

        <div className={styles.field}>
          <label className="label" htmlFor="birth-year">Year you were born</label>
          <input id="birth-year" className={styles.input} inputMode="numeric" autoComplete="bday-year"
            placeholder="1994" value={year} onChange={(e) => setYear(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </div>

        <CountryChips label="Where you grew up" value={country} onChange={setCountry} />

        <div className={styles.switchRow}>
          <span id="moved-label">Did you move country?</span>
          <button type="button" role="switch" aria-checked={moved} aria-labelledby="moved-label"
            className={styles.switch} onClick={() => setMoved((m) => !m)} />
        </div>

        {moved && (
          <>
            <CountryChips label="Moved to" value={movedTo} onChange={setMovedTo} />
            <div className={styles.field}>
              <label className="label" htmlFor="moved-age">At age</label>
              <input id="moved-age" className={styles.input} inputMode="numeric" placeholder="16"
                value={atAge} onChange={(e) => setAtAge(e.target.value.replace(/\D/g, '').slice(0, 2))} />
            </div>
          </>
        )}

        {(problem || error) && <p className={styles.error} role="alert">{problem ?? error}</p>}
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Digging…' : 'Start digging'}</button>
      </form>
    </div>
  )
}
