import { motion, useReducedMotion } from 'framer-motion'
import type { Progress } from '../data/lastfmClient'
import type { TimeCapsule } from '../insights/lastfm'
import { FitHeadline } from '../cards/FitHeadline'
import styles from './Screens.module.css'

const STAGE: Record<Progress['stage'], string> = {
  profile: 'Finding your profile…',
  capsule: 'Opening your time capsule…',
  weeks: 'Digging through your weeks…',
}

/** Loading screen: a spinning cassette, progress, and the time capsule as soon as it arrives. */
export function Digging({ user, progress, capsule }: { user: string; progress?: Progress; capsule?: TimeCapsule | null }) {
  const reduce = useReducedMotion()
  const pct = progress?.stage === 'weeks' && progress.total ? Math.round((progress.done / progress.total) * 100) : undefined
  return (
    <div className={styles.homeWrap} style={{ background: 'var(--ink)', color: 'var(--cream)' }}>
      <main className={styles.screen} aria-busy="true">
        <span className="label">Digging · {user}</span>
        <div className={styles.grow} style={{ alignItems: 'center', textAlign: 'center' }}>
          <motion.svg width="140" height="90" viewBox="0 0 110 70" aria-hidden="true"
            animate={reduce ? undefined : { rotate: [0, -3, 3, 0] }} transition={{ repeat: Infinity, duration: 1.2 }}>
            <rect x="2" y="2" width="106" height="66" rx="8" fill="none" stroke="var(--tangerine)" strokeWidth="4" />
            {[35, 75].map((cx) => (
              <motion.g key={cx} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
                animate={reduce ? undefined : { rotate: 360 }} transition={{ repeat: Infinity, duration: 1.6, ease: 'linear' }}>
                <circle cx={cx} cy="32" r="10" fill="none" stroke="var(--cream)" strokeWidth="4" />
                <line x1={cx} y1="24" x2={cx} y2="40" stroke="var(--cream)" strokeWidth="3" />
              </motion.g>
            ))}
          </motion.svg>
          <p className={styles.lede} role="status">
            {progress ? STAGE[progress.stage] : 'Starting…'}
            {pct !== undefined && <> {pct}%</>}
          </p>
          {pct !== undefined && (
            <div style={{ width: '100%', height: 6, borderRadius: 3, background: 'rgba(243,237,226,0.2)' }}>
              <div style={{ width: `${pct}%`, height: '100%', borderRadius: 3, background: 'var(--tangerine)', transition: 'width 200ms' }} />
            </div>
          )}
        </div>
        {capsule && (
          <section style={{ background: 'var(--cobalt)', borderRadius: 20, padding: 20 }} aria-label="Time capsule">
            <span className="label" style={{ color: 'var(--sun)' }}>Time capsule · today in {capsule.year}</span>
            <FitHeadline text={capsule.title} max={52} min={28} width={294} style={{ marginTop: 10 }} />
            <p style={{ margin: '8px 0 0', fontWeight: 500 }}>{capsule.artist} · {capsule.plays} plays</p>
          </section>
        )}
      </main>
    </div>
  )
}
