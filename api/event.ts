/** POST /api/event { name, props }: logs one analytics line. Only known events and short, simple values. */
const NAMES = new Set(['card_reached', 'share_tapped', 'dig_started'])

export async function POST(request: Request): Promise<Response> {
  try {
    const { name, props } = (await request.json()) as { name?: string; props?: Record<string, unknown> }
    if (!name || !NAMES.has(name)) return new Response(null, { status: 400 })
    const clean: Record<string, string | number> = {}
    for (const [k, v] of Object.entries(props ?? {}).slice(0, 6)) {
      if (/^\w{1,20}$/.test(k) && (typeof v === 'number' || (typeof v === 'string' && v.length <= 40))) clean[k] = v
    }
    console.log(JSON.stringify({ event: name, ...clean, at: new Date().toISOString() }))
    return new Response(null, { status: 204 })
  } catch {
    return new Response(null, { status: 400 })
  }
}
