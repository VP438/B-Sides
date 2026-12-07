import { Fragment, useEffect, useState, type CSSProperties } from 'react'

let ctx: CanvasRenderingContext2D | null | undefined
function widestWord(text: string): number {
  if (ctx === undefined) ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext('2d') : null
  if (!ctx) return 0
  ctx.font = '100px Anton'
  return Math.max(...text.toUpperCase().split(/\s+/).map((w) => ctx!.measureText(w).width))
}

/** Largest size in [min, max] at which every word fits the width; words never break. */
export function fitSize(text: string, max: number, min = 40, width = 334): number {
  const w = widestWord(text)
  if (!w) return max
  return Math.max(min, Math.min(max, Math.floor((width * 100) / w)))
}

type Props = { text: string; max?: number; min?: number; width?: number; as?: 'h1' | 'h2' | 'p'; style?: CSSProperties }

/** Anton display headline that shrinks until its widest word fits the 334px content width. */
export function FitHeadline({ text, max = 120, min = 40, width = 334, as: Tag = 'h2', style }: Props) {
  const [size, setSize] = useState(() => fitSize(text, max, min, width))
  useEffect(() => {
    let live = true
    setSize(fitSize(text, max, min, width))
    document.fonts?.ready.then(() => live && setSize(fitSize(text, max, min, width)))
    return () => { live = false }
  }, [text, max, min, width])
  // Each word sits in a no-wrap span so lines break only between words, never at a hyphen.
  const words = text.split(/\s+/)
  return (
    <Tag className="display" style={{ fontSize: size, ...style }}>
      {words.map((w, i) => (
        <Fragment key={i}>{i > 0 && ' '}<span style={{ whiteSpace: 'nowrap' }}>{w}</span></Fragment>
      ))}
    </Tag>
  )
}
