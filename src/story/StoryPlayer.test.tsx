import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { StoryPlayer } from './StoryPlayer'
import type { Card } from './types'

const placeholderCards: Card[] = [
  { id: 'p1', theme: 'tangerine', alt: 'We went through. 780 weeks.', data: 'one' },
  { id: 'p2', theme: 'lilac', alt: 'Summer at 13.', data: 'two' },
  { id: 'p3', theme: 'cobalt', alt: 'Christmas at 15.', data: 'three' },
]

const renderPlayer = (onExit = vi.fn()) => {
  render(
    <StoryPlayer
      cards={placeholderCards}
      renderCard={(c) => <p>{c.data as string}</p>}
      onExit={onExit}
    />,
  )
  return onExit
}
const position = () => screen.getByRole('progressbar').getAttribute('aria-valuenow')

describe('StoryPlayer', () => {
  it('starts on the first card', () => {
    renderPlayer()
    expect(position()).toBe('1')
    expect(screen.getByText(/We went through\. 780 weeks/)).toBeInTheDocument()
  })

  it('tap zones move forward and back', () => {
    renderPlayer()
    fireEvent.click(screen.getByLabelText('Next card'))
    expect(position()).toBe('2')
    fireEvent.click(screen.getByLabelText('Previous card'))
    expect(position()).toBe('1')
  })

  it('arrow keys move between cards and stop at the last card', () => {
    renderPlayer()
    for (let i = 0; i < 5; i++) act(() => { fireEvent.keyDown(window, { key: 'ArrowRight' }) })
    expect(position()).toBe('3')
    expect(screen.getByLabelText('Next card')).toBeDisabled()
    act(() => { fireEvent.keyDown(window, { key: 'ArrowLeft' }) })
    expect(position()).toBe('2')
  })

  it('back on the first card exits to the form', () => {
    const onExit = renderPlayer()
    fireEvent.click(screen.getByLabelText('Back to the form'))
    expect(onExit).toHaveBeenCalledOnce()
  })

  it('renders one progress segment per card', () => {
    renderPlayer()
    expect(screen.getByRole('progressbar').children).toHaveLength(3)
  })
})
