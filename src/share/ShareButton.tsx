import { useRef, useState } from 'react'
import { ShareImage, type ShareRow } from './ShareImage'
import { shareImage, type ShareResult } from './shareCard'
import { track } from '../analytics'

const MESSAGES: Partial<Record<ShareResult, string>> = {
  downloaded: 'Saved the image. Add it to your story from your photos.',
  failed: "Couldn't make the image on this device.",
}

/** "Share to story" button plus the off-screen image it exports. */
export function ShareButton({ rows, path, onShared }: { rows: ShareRow[]; path: 'charts' | 'lastfm'; onShared?: (r: ShareResult) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ShareResult>()
  return (
    <>
      <button type="button" className="btn" disabled={busy} onClick={async () => {
        if (!ref.current) return
        setBusy(true)
        const r = await shareImage(ref.current)
        setBusy(false)
        setResult(r)
        track('share_tapped', { path, result: r })
        onShared?.(r)
      }}>
        {busy ? 'Making your image…' : 'Share to story'}
      </button>
      {result && MESSAGES[result] && <p role="status" style={{ margin: 0, fontSize: 15, fontWeight: 500 }}>{MESSAGES[result]}</p>}
      <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
        <ShareImage ref={ref} rows={rows} />
      </div>
    </>
  )
}
