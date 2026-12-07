export type Country = 'UK' | 'IE' | 'US' | 'CA' | 'AU'
export type Theme = 'ink' | 'tangerine' | 'lilac' | 'cream' | 'cobalt'

export type Card = {
  id: string
  theme: Theme
  /** Text alternative read by screen readers for the whole card. */
  alt: string
  data: unknown
}

export const themeColors: Record<Theme, { bg: string; fg: string; accent: string }> = {
  ink: { bg: 'var(--ink)', fg: 'var(--cream)', accent: 'var(--tangerine)' },
  tangerine: { bg: 'var(--tangerine)', fg: 'var(--ink)', accent: 'var(--cream)' },
  lilac: { bg: 'var(--lilac)', fg: 'var(--ink)', accent: 'var(--ink)' },
  cream: { bg: 'var(--cream)', fg: 'var(--ink)', accent: 'var(--tangerine)' },
  cobalt: { bg: 'var(--cobalt)', fg: 'var(--cream)', accent: 'var(--sun)' },
}
