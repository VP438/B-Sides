import { useState, type FormEvent } from 'react'
import styles from './Screens.module.css'

const USERNAME = /^[A-Za-z][\w-]{1,14}$/

type Props = { initial?: string; error?: string; onBack: () => void; onCharts: () => void; onSubmit: (user: string) => void }

export function LastfmForm({ initial = '', error, onBack, onCharts, onSubmit }: Props) {
  const [user, setUser] = useState(initial)
  const [problem, setProblem] = useState<string>()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const u = user.trim()
    if (!USERNAME.test(u)) return setProblem('Last.fm usernames are 2–15 letters, numbers, - or _, starting with a letter.')
    setProblem(undefined)
    onSubmit(u)
  }
  return (
    <div className={styles.formWrap}>
      <form className={styles.screen} onSubmit={submit} noValidate>
        <button type="button" className={styles.back} onClick={onBack}>← Back</button>
        <h1 className="display" style={{ fontSize: 64 }}>Dig up your history</h1>
        <div className={styles.field}>
          <label className="label" htmlFor="lastfm-user">Last.fm username</label>
          <input id="lastfm-user" className={styles.input} autoCapitalize="none" autoCorrect="off" spellCheck={false}
            autoComplete="username" placeholder="yourname" value={user} onChange={(e) => setUser(e.target.value)} />
        </div>
        <p className={styles.note}>
          We only read your public scrobbles, nothing else. Your history starts from when you connected Last.fm.
        </p>
        {(problem || error) && (
          <div className={styles.field} role="alert">
            <p className={styles.error}>{problem ?? error}</p>
            {error && <button type="button" className="btn btn--secondary" onClick={onCharts}>Dig through the charts instead</button>}
          </div>
        )}
        <button type="submit" className="btn">Dig up my history</button>
      </form>
    </div>
  )
}
