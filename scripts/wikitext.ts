/**
 * Just enough of a wikitext → HTML converter for Wikipedia's number 1 tables: tables, rows, header and
 * data cells with rowspan/colspan, links, a few inline templates. References and other templates are dropped.
 */

/** Removes <ref>…</ref>, <ref …/> and HTML comments. */
function stripRefs(s: string): string {
  return s
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref\b[^>]*\/>/gi, '')
    .replace(/<ref\b[^>]*>[\s\S]*?<\/ref>/gi, '')
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** {{dts|1999|12|25}}, {{dts|1999|December|25}} or {{dts|25 December 1999}} → "25 December 1999". */
function dateText(p: string[]): string {
  if (p.length >= 2 && /^\d{4}$/.test(p[0])) {
    const month = /^\d{1,2}$/.test(p[1]) ? MONTHS[Number(p[1]) - 1] : p[1]
    return [p[2], month, p[0]].filter(Boolean).join(' ')
  }
  return p.join(' ')
}

/** Text a template contributes to a table cell; most contribute nothing. */
function templateText(inner: string): string {
  const parts = inner.split('|').map((p) => p.trim())
  const name = parts[0].toLowerCase().replace(/_/g, ' ')
  const positional = parts.slice(1).filter((p) => !/^\w[\w\s-]*=/.test(p))
  // Typography helpers: apostrophes next to quotes, and the slash between double A-sides.
  if (["'", "'-", "-'", "' '"].includes(name)) return "'"
  if (name === '\\' || name === '/') return ' / '
  if (['abbr', 'nowrap', 'small', 'nobold', 'center', 'lang-en', 'tooltip'].includes(name)) return positional[0] ?? ''
  if (name === 'sort' || name === 'sortname') return name === 'sortname' ? positional.slice(0, 2).join(' ') : (positional[1] ?? positional[0] ?? '')
  if (name === 'dts' || name === 'date' || name === 'start date') return dateText(positional)
  if (name === 'flagicon' || name.startsWith('cite') || name === 'efn' || name === 'refn' || name === 'sfn') return ''
  if (name === 'ndash' || name === '–') return '–'
  if (name === 'hs' || name === 'hidden') return ''
  return ''
}

/** Resolves templates innermost-first, so nested ones work. */
function resolveTemplates(s: string): string {
  let prev
  do {
    prev = s
    s = s.replace(/\{\{([^{}]*)\}\}/g, (_, inner: string) => templateText(inner.replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2')))
  } while (s !== prev)
  return s
}

function resolveInline(s: string): string {
  return s
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'{2,}/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<\/?(?:small|span|div|sup|sub|center|nowiki)[^>]*>/gi, '')
}

const ENTITIES: Record<string, string> = { nbsp: ' ', amp: '&', ndash: '–', mdash: '—', quot: '"', apos: "'", lt: '<', gt: '>', thinsp: ' ' }
const decode = (s: string) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&(\w+);/g, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Splits "attrs | content" when the part before the first single pipe looks like attributes. */
function cell(raw: string, tag: 'td' | 'th'): string {
  const m = /^([^|]*?)\|(?!\|)([\s\S]*)$/.exec(raw)
  let attrs = '', content = raw
  // "attrs|content", or "|content" with empty attributes (a row line that starts with "||").
  if (m && /^\s*(?:[\w-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"']+)\s*)*$/.test(m[1])) { attrs = m[1]; content = m[2] }
  const keep = [...attrs.matchAll(/(rowspan|colspan)\s*=\s*"?(\d+)"?/gi)].map((a) => `${a[1].toLowerCase()}="${a[2]}"`).join(' ')
  return `<${tag}${keep ? ' ' + keep : ''}>${esc(decode(content).trim())}</${tag}>`
}

/** Converts every wikitable on the page to HTML (other text is dropped). */
export function wikitextToHtml(wikitext: string): string {
  const text = resolveInline(resolveTemplates(stripRefs(wikitext)))
  const out: string[] = []
  let inTable = 0
  let row: string[] | null = null
  let last: { kind: 'td' | 'th'; raw: string }[] = []
  const flushRow = () => {
    if (row) {
      row.push(...last.map((c) => cell(c.raw, c.kind)))
      if (row.length) out.push(`<tr>${row.join('')}</tr>`)
    }
    row = null
    last = []
  }
  for (const line of text.split('\n')) {
    const l = line.trim()
    if (l.startsWith('{|')) {
      inTable++
      if (inTable === 1) out.push(/wikitable/.test(l) ? '<table class="wikitable">' : '<table>')
      row = []
      continue
    }
    if (!inTable) {
      // Year headings (Australian decade pages put each year's table under ==1990==).
      const year = /^=+\s*((?:19|20)\d\d)\b[^=]*=+$/.exec(l)
      if (year) out.push(`<h2>${year[1]}</h2>`)
      continue
    }
    if (l.startsWith('|}')) {
      inTable--
      if (inTable === 0) { flushRow(); out.push('</table>') }
      continue
    }
    if (inTable > 1) continue
    if (l.startsWith('|+')) continue
    if (l.startsWith('|-')) { flushRow(); row = []; continue }
    if (l.startsWith('!')) {
      row ??= []
      for (const c of l.slice(1).split(/!!|\|\|/)) last.push({ kind: 'th', raw: c })
      continue
    }
    if (l.startsWith('|')) {
      row ??= []
      for (const c of l.slice(1).split('||')) last.push({ kind: 'td', raw: c })
      continue
    }
    if (last.length && l) last[last.length - 1].raw += ' ' + l
  }
  return out.join('\n')
}
