import { forwardRef } from 'react'
import { fitSize } from '../cards/FitHeadline'

export type ShareRow = { label: string; value: string }

/**
 * The image that gets shared: a 360×640 Side B cassette card, exported at 3× to 1080×1920.
 * Inline styles only, so the export doesn't depend on CSS modules.
 */
export const ShareImage = forwardRef<HTMLDivElement, { rows: ShareRow[] }>(function ShareImage({ rows }, ref) {
  return (
    <div ref={ref} style={{
      width: 360, height: 640, background: '#FF5A1F', color: '#14110F', padding: '40px 26px 28px',
      display: 'flex', flexDirection: 'column', fontFamily: "'Space Grotesk', sans-serif", boxSizing: 'border-box',
    }}>
      <div style={{ fontWeight: 700, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' }}>Side B</div>
      <div style={{ fontFamily: 'Anton, sans-serif', fontSize: 72, lineHeight: 0.92, textTransform: 'uppercase', marginTop: 8 }}>
        Your <span style={{ whiteSpace: 'nowrap' }}>B-Sides</span>
      </div>
      <div style={{
        marginTop: 18, flex: 1, background: '#14110F', color: '#F3EDE2', borderRadius: 22, padding: 18,
        display: 'flex', flexDirection: 'column', gap: 10,
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 10, letterSpacing: 2, textTransform: 'uppercase' }}>
          <span>B-Sides · Side B</span><span>C90</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 38, padding: '4px 0 6px' }}>
          {[0, 1].map((i) => <span key={i} style={{ width: 44, height: 44, borderRadius: '50%', border: '5px solid #F3EDE2', boxSizing: 'border-box' }} />)}
        </div>
        {rows.map((r) => (
          <div key={r.label} style={{ borderTop: '1px solid rgba(243,237,226,0.22)', paddingTop: 9 }}>
            <div style={{ fontWeight: 700, fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#FFD23F' }}>{r.label}</div>
            <div style={{ fontFamily: 'Anton, sans-serif', textTransform: 'uppercase', lineHeight: 1, marginTop: 3,
              fontSize: fitSize(r.value, 30, 18, 286) }}>{r.value}</div>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontWeight: 700, fontSize: 13 }}>Dig up the songs you forgot</span>
        <span style={{ fontFamily: 'Anton, sans-serif', fontSize: 20, textTransform: 'uppercase' }}>B-Sides</span>
      </div>
    </div>
  )
})
