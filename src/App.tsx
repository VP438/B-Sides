import { useCallback, useState } from 'react'
import { Home } from './app/Home'
import { ChartsForm } from './app/ChartsForm'
import { LastfmSoon } from './app/LastfmSoon'
import { StoryPlayer } from './story/StoryPlayer'
import { renderChartsCard } from './cards/ChartsCards'
import { chartsCards, type ChartsInput } from './insights/charts'
import { loadCountry, type ChartData } from './data/charts'
import type { Card } from './story/types'

type Screen =
  | { name: 'home' }
  | { name: 'charts-form' }
  | { name: 'lastfm' }
  | { name: 'charts-story'; cards: Card[] }

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' })
  const [chartsInput, setChartsInput] = useState<ChartsInput>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()

  const goHome = useCallback(() => setScreen({ name: 'home' }), [])
  const goChartsForm = useCallback(() => setScreen({ name: 'charts-form' }), [])
  const goLastfm = useCallback(() => setScreen({ name: 'lastfm' }), [])

  const digCharts = async (input: ChartsInput) => {
    setChartsInput(input)
    setBusy(true)
    setError(undefined)
    try {
      const countries = [input.country, ...(input.moved ? [input.moved.country] : [])]
      const data: ChartData = {}
      await Promise.all(countries.map(async (c) => { data[c] = await loadCountry(c) }))
      const cards = chartsCards(data, input)
      if (!cards.length) setError("We couldn't find enough chart data for those years. Try another year or country.")
      else setScreen({ name: 'charts-story', cards })
    } catch {
      setError("We couldn't load the charts just now. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  switch (screen.name) {
    case 'home':
      return <Home onCharts={goChartsForm} onLastfm={goLastfm} />
    case 'charts-form':
      return <ChartsForm initial={chartsInput} busy={busy} error={error} onBack={goHome} onSubmit={digCharts} />
    case 'lastfm':
      return <LastfmSoon onBack={goHome} onCharts={goChartsForm} />
    case 'charts-story':
      return (
        <StoryPlayer cards={screen.cards} onExit={goChartsForm}
          renderCard={(c) => renderChartsCard(c, { onLastfm: goLastfm })} />
      )
  }
}
