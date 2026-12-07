import { useState } from 'react'
import { Logo } from './app/Logo'
import { StoryPlayer } from './story/StoryPlayer'
import { PlaceholderCard, type PlaceholderData } from './cards/PlaceholderCard'
import { placeholderCards } from './cards/placeholders'

type Screen = 'home' | 'story'

export default function App() {
  const [screen, setScreen] = useState<Screen>('home')

  if (screen === 'story') {
    return (
      <StoryPlayer
        cards={placeholderCards}
        renderCard={(c) => <PlaceholderCard data={c.data as PlaceholderData} />}
        onExit={() => setScreen('home')}
      />
    )
  }

  return (
    <main style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
      <Logo />
      <button type="button" className="btn" style={{ background: 'var(--tangerine)', borderColor: 'var(--tangerine)', color: 'var(--ink)' }}
        onClick={() => setScreen('story')}>
        Preview story
      </button>
    </main>
  )
}
