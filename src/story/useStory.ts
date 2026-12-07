import { useCallback, useState } from 'react'

export type Direction = 1 | -1

/** Index state for the story player. Going back from the first card calls onExit. */
export function useStory(count: number, onExit?: () => void) {
  const [state, setState] = useState<{ index: number; direction: Direction }>({ index: 0, direction: 1 })

  const next = useCallback(() => {
    setState((s) => (s.index < count - 1 ? { index: s.index + 1, direction: 1 } : s))
  }, [count])

  const back = useCallback(() => {
    setState((s) => {
      if (s.index === 0) {
        onExit?.()
        return s
      }
      return { index: s.index - 1, direction: -1 }
    })
  }, [onExit])

  return { ...state, next, back }
}
