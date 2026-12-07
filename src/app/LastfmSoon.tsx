import styles from './Screens.module.css'

/** Placeholder until the Last.fm path ships (milestone 5). */
export function LastfmSoon({ onBack, onCharts }: { onBack: () => void; onCharts: () => void }) {
  return (
    <div className={styles.formWrap}>
      <main className={styles.screen}>
        <button type="button" className={styles.back} onClick={onBack}>← Back</button>
        <div className={styles.grow}>
          <h1 className="display" style={{ fontSize: 64 }}>Last.fm digs are coming soon</h1>
          <p className={styles.lede}>For now, dig through the charts from the years you grew up in.</p>
        </div>
        <button type="button" className="btn" onClick={onCharts}>Dig through the charts</button>
      </main>
    </div>
  )
}
