import { FitHeadline } from '../cards/FitHeadline'
import styles from './Screens.module.css'

export function Home({ onCharts, onLastfm, onAbout }: { onCharts: () => void; onLastfm?: () => void; onAbout: () => void }) {
  return (
    <div className={styles.homeWrap}>
      <main className={`${styles.screen} ${styles.home}`}>
        <span className="label">B-Sides</span>
        <div className={styles.grow}>
          <FitHeadline as="h1" text="Dig up the songs you forgot" max={96} />
          <p className={styles.lede}>Wrapped shows your year. <span style={{ whiteSpace: 'nowrap' }}>B-Sides</span> shows everything before it.</p>
        </div>
        <div className={styles.buttons}>
          <button type="button" className="btn" onClick={onCharts}>Dig through the charts</button>
          {onLastfm && <button type="button" className="btn btn--secondary" onClick={onLastfm}>I use Last.fm</button>}
        </div>
        <p className={styles.footer}>
          No login. No downloads. ·{' '}
          <button type="button" onClick={onAbout} style={{ background: 'none', border: 0, padding: 0, font: 'inherit', textDecoration: 'underline', cursor: 'pointer' }}>About</button>
        </p>
      </main>
    </div>
  )
}
