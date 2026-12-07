import { PAGE_LINKS } from '../data/credits'
import { LASTFM_ENABLED } from '../features'
import styles from './Screens.module.css'

export function About({ onBack }: { onBack: () => void }) {
  return (
    <div className={styles.formWrap}>
      <main className={styles.screen}>
        <button type="button" className={styles.back} onClick={onBack}>← Back</button>
        <h1 className="display" style={{ fontSize: 72 }}>About <span style={{ whiteSpace: 'nowrap' }}>B-Sides</span></h1>
        <p className={styles.lede}>
          B-Sides digs up the songs you forgot you loved. No login, no downloads, and nothing about you is stored.
        </p>
        <section className={styles.field}>
          <h2 className="label">Chart data from Wikipedia</h2>
          <p className={styles.note}>
            Number 1 singles come from Wikipedia's lists of number-one singles, used under the{' '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a> licence.
            Thanks to everyone who keeps those lists up to date.
          </p>
          <ul className={styles.note} style={{ paddingLeft: 18, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {PAGE_LINKS.map((l) => (
              <li key={l.label}><a href={l.href} target="_blank" rel="noreferrer">{l.label}</a></li>
            ))}
          </ul>
        </section>
        {LASTFM_ENABLED ? (
          <section className={styles.field}>
            <h2 className="label">Last.fm</h2>
            <p className={styles.note}>
              Personal history comes from your public scrobbles through the{' '}
              <a href="https://www.last.fm/api" target="_blank" rel="noreferrer">Last.fm API</a>. B-Sides isn't
              affiliated with Last.fm or Spotify; song links open a Spotify search.
            </p>
          </section>
        ) : (
          <section className={styles.field}>
            <h2 className="label">Song links</h2>
            <p className={styles.note}>B-Sides isn't affiliated with Spotify; song links open a Spotify search.</p>
          </section>
        )}
        <section className={styles.field}>
          <h2 className="label">Privacy</h2>
          <p className={styles.note}>
            We count which cards people reach and when they share, with no cookies and nothing that identifies you.
          </p>
        </section>
      </main>
    </div>
  )
}
