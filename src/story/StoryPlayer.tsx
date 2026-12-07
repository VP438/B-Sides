import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useEffect, type ReactNode } from 'react'
import type { Card } from './types'
import { themeColors } from './types'
import { ProgressBar } from './ProgressBar'
import { TapZones } from './TapZones'
import { useStory } from './useStory'
import styles from './Story.module.css'

type Props = {
  cards: Card[]
  renderCard: (card: Card) => ReactNode
  onExit?: () => void
  /** Called with each card the person reaches, including the first. */
  onCardShown?: (card: Card, index: number) => void
}

export function StoryPlayer({ cards, renderCard, onExit, onCardShown }: Props) {
  const { index, direction, next, back } = useStory(cards.length, onExit)
  const reduceMotion = useReducedMotion()
  const card = cards[index]
  const colors = themeColors[card.theme]

  useEffect(() => { onCardShown?.(card, index) }, [card, index, onCardShown])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); next() }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); back() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [next, back])

  const offset = reduceMotion ? 0 : 40
  return (
    <div className={styles.stage} style={{ background: colors.bg }}>
      <section className={styles.card} aria-roledescription="story" aria-label="B-Sides story"
        style={{ background: colors.bg, color: colors.fg, ['--accent' as string]: colors.accent }}>
        <ProgressBar count={cards.length} index={index} />
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.div
            key={card.id}
            className={styles.content}
            custom={direction}
            initial={{ opacity: 0, x: direction * offset }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -direction * offset }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            data-testid="story-card"
          >
            {/* The text alternative is announced on every card change; the card stays browsable for its buttons. */}
            <p className="sr-only" aria-live="polite">{card.alt}</p>
            <div className={styles.visual}>{renderCard(card)}</div>
          </motion.div>
        </AnimatePresence>
        <TapZones onBack={back} onNext={next} isFirst={index === 0} isLast={index === cards.length - 1} />
      </section>
    </div>
  )
}
