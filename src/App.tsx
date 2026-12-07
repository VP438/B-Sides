import { lazy, Suspense, useCallback, useState, type ReactNode } from 'react'
import { Home } from './app/Home'
import { ChartsForm } from './app/ChartsForm'
import { LastfmForm } from './app/LastfmForm'
import { track } from './analytics'
import { LASTFM_ENABLED } from './features'
import { chartsCards, type ChartsInput } from './insights/charts'
import { lastfmCards, timeCapsule, type TimeCapsule } from './insights/lastfm'
import { loadCountry, type ChartData } from './data/charts'
import { digHistory, LastfmError, type Progress } from './data/lastfmClient'
import type { Card } from './story/types'

// Everything past the first screens (and the animation library they use) loads on demand.
const StoryPlayer = lazy(() => import('./story/StoryPlayer').then((m) => ({ default: m.StoryPlayer })))
const Digging = lazy(() => import('./app/Digging').then((m) => ({ default: m.Digging })))
const About = lazy(() => import('./app/About').then((m) => ({ default: m.About })))
const chartsRenderer = () => import('./cards/ChartsCards').then((m) => m.renderChartsCard)
const lastfmRenderer = () => import('./cards/LastfmCards').then((m) => m.renderLastfmCard)
type Render = (c: Card) => ReactNode

type Screen =
  | { name: 'home' }
  | { name: 'about' }
  | { name: 'charts-form' }
  | { name: 'lastfm-form' }
  | { name: 'digging'; user: string }
  | { name: 'charts-story'; cards: Card[] }
  | { name: 'lastfm-story'; cards: Card[] }

const LASTFM_ERRORS: Record<LastfmError['kind'], string> = {
  not_found: "We couldn't find that username on Last.fm. Check the spelling and try again.",
  private: "That profile's scrobbles are private, so we couldn't find any to dig through.",
  empty: "We couldn't find scrobbles for this username.",
  rate_limited: 'Last.fm is busy right now. Give it a minute and try again.',
  network: "We couldn't reach Last.fm just now. Check your connection and try again.",
}

/** In development, the username "demo" digs through the fixture history instead of calling Last.fm. */
async function dig(user: string, onProgress: (p: Progress) => void, onCapsule: Parameters<typeof digHistory>[2]) {
  if (import.meta.env.DEV && user.toLowerCase() === 'demo') {
    const f = await import('./fixtures/lastfm')
    onCapsule(f.lastfmCapsule)
    for (let i = 0; i <= 10; i++) { onProgress({ stage: 'weeks', done: i, total: 10 }); await new Promise((r) => setTimeout(r, 120)) }
    return { info: f.lastfmInfo, weeks: f.lastfmWeeks, capsule: f.lastfmCapsule, now: f.FIXTURE_NOW }
  }
  return { ...(await digHistory(user, onProgress, onCapsule)), now: new Date() }
}

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [chartsInput, setChartsInput] = useState<ChartsInput>()
  const [lastfmUser, setLastfmUser] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const [progress, setProgress] = useState<Progress>()
  const [capsule, setCapsule] = useState<TimeCapsule | null>()
  const [render, setRender] = useState<{ fn: Render }>()

  const goHome = useCallback(() => { setError(undefined); setScreen({ name: 'home' }) }, [])
  const goChartsForm = useCallback(() => { setError(undefined); setScreen({ name: 'charts-form' }) }, [])
  const goLastfm = useCallback(() => { setError(undefined); setScreen({ name: 'lastfm-form' }) }, [])
  const backToLastfm = useCallback(() => setScreen({ name: 'lastfm-form' }), [])
  const goAbout = useCallback(() => setScreen({ name: 'about' }), [])
  const chartsShown = useCallback((c: Card, i: number) => track('card_reached', { path: 'charts', card: c.id, index: i }), [])
  const lastfmShown = useCallback((c: Card, i: number) => track('card_reached', { path: 'lastfm', card: c.id, index: i }), [])

  const digCharts = async (input: ChartsInput) => {
    setChartsInput(input)
    track('dig_started', { path: 'charts', country: input.country, moved: input.moved ? 1 : 0 })
    setBusy(true)
    setError(undefined)
    try {
      const countries = [input.country, ...(input.moved ? [input.moved.country] : [])]
      const data: ChartData = {}
      await Promise.all(countries.map(async (c) => { data[c] = await loadCountry(c) }))
      const cards = chartsCards(data, input)
      const renderChartsCard = await chartsRenderer()
      setRender({ fn: (c) => renderChartsCard(c, LASTFM_ENABLED ? { onLastfm: goLastfm } : { onDigAgain: goChartsForm }) })
      if (!cards.length) setError("We couldn't find enough chart data for those years. Try another year or country.")
      else setScreen({ name: 'charts-story', cards })
    } catch {
      setError("We couldn't load the charts just now. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  const digLastfm = async (user: string) => {
    setLastfmUser(user)
    track('dig_started', { path: 'lastfm' })
    setError(undefined)
    setProgress(undefined)
    setCapsule(undefined)
    setScreen({ name: 'digging', user })
    try {
      const data = await dig(user, setProgress, (c) => setCapsule(timeCapsule(c) ?? null))
      const cards = lastfmCards(data, data.now)
      const renderLastfmCard = await lastfmRenderer()
      setRender({ fn: (c) => renderLastfmCard(c, { onDigAgain: goLastfm }) })
      if (!cards.length) {
        setError('There aren\'t enough scrobbles here yet: we need about six months of listening to dig through.')
        setScreen({ name: 'lastfm-form' })
      } else {
        setScreen({ name: 'lastfm-story', cards })
      }
    } catch (e) {
      setError(e instanceof LastfmError ? LASTFM_ERRORS[e.kind] : LASTFM_ERRORS.network)
      setScreen({ name: 'lastfm-form' })
    }
  }

  return <Suspense fallback={<div style={{ minHeight: '100%', background: 'var(--ink)' }} />}>{view()}</Suspense>

  function view() {
  switch (screen.name) {
    case 'home':
      return <Home onCharts={goChartsForm} onLastfm={LASTFM_ENABLED ? goLastfm : undefined} onAbout={goAbout} />
    case 'about':
      return <About onBack={goHome} />
    case 'charts-form':
      return <ChartsForm initial={chartsInput} busy={busy} error={error} onBack={goHome} onSubmit={digCharts} />
    case 'lastfm-form':
      return <LastfmForm initial={lastfmUser} error={error} onBack={goHome} onCharts={goChartsForm} onSubmit={digLastfm} />
    case 'digging':
      return <Digging user={screen.user} progress={progress} capsule={capsule} />
    case 'charts-story':
      return <StoryPlayer cards={screen.cards} onExit={goChartsForm} onCardShown={chartsShown} renderCard={render!.fn} />
    case 'lastfm-story':
      return <StoryPlayer cards={screen.cards} onExit={backToLastfm} onCardShown={lastfmShown} renderCard={render!.fn} />
  }
  }
}
