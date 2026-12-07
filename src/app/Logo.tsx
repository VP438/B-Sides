/** B-Sides wordmark: a condensed "B-SIDES" with a small cassette mark. */
export function Logo({ size = 72 }: { size?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: size * 0.18 }}>
      <svg width={size * 1.1} height={size * 0.7} viewBox="0 0 110 70" aria-hidden="true">
        <rect x="2" y="2" width="106" height="66" rx="8" fill="none" stroke="var(--tangerine)" strokeWidth="4" />
        <circle cx="35" cy="32" r="10" fill="none" stroke="var(--cream)" strokeWidth="4" />
        <circle cx="75" cy="32" r="10" fill="none" stroke="var(--cream)" strokeWidth="4" />
        <path d="M24 68 L32 52 H78 L86 68" fill="none" stroke="var(--tangerine)" strokeWidth="4" />
      </svg>
      <h1 className="display" style={{ fontSize: size, color: 'var(--cream)' }}>
        B-Sides
      </h1>
    </div>
  )
}
