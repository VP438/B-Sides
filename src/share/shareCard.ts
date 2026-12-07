import { toBlob } from 'html-to-image'

export type ShareResult = 'shared' | 'downloaded' | 'cancelled' | 'failed'

/** Renders the node to a 1080×1920 PNG. */
export async function renderPng(node: HTMLElement): Promise<Blob> {
  await document.fonts?.ready
  const blob = await toBlob(node, { pixelRatio: 3, cacheBust: true, width: 360, height: 640 })
  if (!blob) throw new Error('Could not render the share image')
  return blob
}

/** Opens the phone's share sheet with the image, or downloads it where sharing files isn't supported. */
export async function shareImage(node: HTMLElement, fileName = 'my-b-sides.png'): Promise<ShareResult> {
  let blob: Blob
  try { blob = await renderPng(node) } catch { return 'failed' }
  const file = new File([blob], fileName, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My B-Sides', text: 'Dig up the songs you forgot' })
      return 'shared'
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(blob)
  const a = Object.assign(document.createElement('a'), { href: url, download: fileName })
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
