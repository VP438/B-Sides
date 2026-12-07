import type { Card } from '../story/types'
import type { PlaceholderData } from './PlaceholderCard'

const make = (id: string, theme: Card['theme'], data: PlaceholderData): Card => ({
  id, theme, data, alt: `${data.label}. ${data.headline}. ${data.body}`,
})

export const placeholderCards: Card[] = [
  make('p1', 'tangerine', { label: 'We went through', headline: '780 weeks', body: 'of UK charts, from age 10 to 25.' }),
  make('p2', 'lilac', { label: 'The summer you were 13', headline: 'Umbrella', body: 'Rihanna, 10 weeks at number 1.' }),
  make('p3', 'cobalt', { label: 'Christmas at 15', headline: 'Killing in the Name', body: 'Rage Against the Machine.' }),
]
