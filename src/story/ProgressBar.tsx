import styles from './Story.module.css'

export function ProgressBar({ count, index }: { count: number; index: number }) {
  return (
    <div
      className={styles.progress}
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={count}
      aria-valuenow={index + 1}
      aria-label={`Card ${index + 1} of ${count}`}
    >
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={styles.segment} data-filled={i <= index} />
      ))}
    </div>
  )
}
