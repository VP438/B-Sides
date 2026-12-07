import { FitHeadline } from '../cards/FitHeadline'
import styles from './Screens.module.css'

export function Home({ onCharts, onLastfm }: { onCharts: () => void; onLastfm: () => void }) {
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
          <button type="button" className="btn btn--secondary" onClick={onLastfm}>I use Last.fm</button>
        </div>
        <p className={styles.footer}>No login. No downloads.</p>
      </main>
    </div>
  )
}
