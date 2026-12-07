/**
 * Minimal, cookie-free event counting: card reached and share tapped. Events go to /api/event, which
 * writes one log line each (read them in Vercel's logs). No personal data: Last.fm usernames and
 * birth years are never sent.
 */
export type EventName = 'card_reached' | 'share_tapped' | 'dig_started'

export function track(name: EventName, props: Record<string, string | number> = {}) {
  if (import.meta.env.DEV || typeof navigator === 'undefined') return
  const body = JSON.stringify({ name, props })
  try {
    if (!navigator.sendBeacon?.('/api/event', new Blob([body], { type: 'application/json' }))) {
      void fetch('/api/event', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } })
    }
  } catch { /* analytics must never break the app */ }
}
