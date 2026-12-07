import styles from './Story.module.css'

export function TapZones({ onBack, onNext, isFirst, isLast }: {
  onBack: () => void
  onNext: () => void
  isFirst: boolean
  isLast: boolean
}) {
  return (
    <div className={styles.tapZones}>
      <button type="button" className={styles.tapBack} onClick={onBack}
        aria-label={isFirst ? 'Back to the form' : 'Previous card'} />
      <button type="button" className={styles.tapNext} onClick={onNext}
        aria-label="Next card" disabled={isLast} />
    </div>
  )
}
