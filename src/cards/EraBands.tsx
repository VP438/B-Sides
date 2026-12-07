import { motion, useReducedMotion } from 'framer-motion'
import type { ReactNode } from 'react'
import styles from './Cards.module.css'

/** Era bands that rise in one after another, 80ms apart (fade only with reduced motion). */
export function EraBands({ children }: { children: ReactNode[] }) {
  const reduce = useReducedMotion()
  return (
    <div className={styles.eras}>
      {children.map((child, i) => (
        <motion.div key={i} className={styles.era}
          initial={{ opacity: 0, y: reduce ? 0 : 24 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 + i * 0.08, duration: 0.3, ease: 'easeOut' }}>
          {child}
        </motion.div>
      ))}
    </div>
  )
}
