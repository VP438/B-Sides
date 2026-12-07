import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'

/** Counts up from 0 to `to` over 600ms; shows the final number at once with reduced motion. */
export function CountUp({ to, className }: { to: number; className?: string }) {
  const reduce = useReducedMotion()
  const [value, setValue] = useState(reduce ? to : 0)
  useEffect(() => {
    if (reduce) { setValue(to); return }
    const controls = animate(0, to, { duration: 0.6, ease: 'easeOut', onUpdate: (v) => setValue(Math.round(v)) })
    return () => controls.stop()
  }, [to, reduce])
  return <div className={className}>{value.toLocaleString('en-GB')}</div>
}
