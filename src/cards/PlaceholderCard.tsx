export type PlaceholderData = { label: string; headline: string; body: string }

export function PlaceholderCard({ data }: { data: PlaceholderData }) {
  return (
    <>
      <span className="label">{data.label}</span>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
        <h2 className="display" style={{ fontSize: 88 }}>{data.headline}</h2>
      </div>
      <p style={{ margin: 0, fontSize: 18, fontWeight: 500 }}>{data.body}</p>
    </>
  )
}
