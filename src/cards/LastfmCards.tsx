import { useState } from 'react'
import type { Card } from '../story/types'
import type {
  Comeback, GotAway, LastfmLostFound, LastfmShare, LastfmWentThrough, ListeningEra, TimeCapsule,
} from '../insights/lastfm'
import { copySongLinks } from '../share/links'
import { ShareButton } from '../share/ShareButton'
import { FitHeadline } from './FitHeadline'
import { CountUp } from './CountUp'
import { EraBands } from './EraBands'
import styles from './Cards.module.css'

const fmt = (n: number) => n.toLocaleString('en-GB')
const monthYear = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const timeOfDay = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const plural = (n: number, w: string) => `${fmt(n)} ${w}${n === 1 ? '' : 's'}`
function gapText(days: number) {
  const months = Math.round(days / 30.44)
  return months >= 24 ? `${Math.floor(months / 12)} years` : plural(months, 'month')
}

function WentThroughCard({ d }: { d: LastfmWentThrough }) {
  return (
    <>
      <span className="label">We went through</span>
      <div className={styles.fill}>
        <CountUp className={styles.stat} to={d.years} />
        <FitHeadline text={`${d.years === 1 ? 'year' : 'years'} of scrobbles`} max={64} />
        <p className={styles.bodyLarge}>
          {plural(d.plays, 'play')}. {plural(d.artists, 'artist')}.<br />
          And <strong>{plural(d.forgotten, 'song')}</strong> you haven't played in over a year.
        </p>
      </div>
      <p className={`${styles.body} ${styles.dim}`}>Tap to start digging →</p>
    </>
  )
}

function GotAwayCard({ d }: { d: GotAway }) {
  return (
    <>
      <span className="label">The one that got away</span>
      <div className={styles.fill}>
        <FitHeadline text={d.artist} max={110} />
        <p className={styles.bodyLarge}>{d.peak} plays in three weeks, back in {monthYear(d.peakFrom)}.</p>
      </div>
      <p className={styles.body}>Then nothing. {gapText(d.silenceWeeks * 7)} of silence.</p>
    </>
  )
}

function TimeCapsuleCard({ d }: { d: TimeCapsule }) {
  return (
    <>
      <span className="label">Time capsule · today in {d.year}</span>
      <div className={styles.fill}>
        <FitHeadline text={d.title} max={110} />
        <p className={styles.bodyLarge}>{d.artist}</p>
      </div>
      <p className={styles.body}>
        <span className={styles.accent}>{plural(d.plays, 'play')}</span> on this day. Last one at {timeOfDay(d.lastPlayed)}.
      </p>
    </>
  )
}

function ErasCard({ d }: { d: { eras: ListeningEra[] } }) {
  return (
    <>
      <span className="label">Your eras</span>
      <div className={styles.fill}>
        <EraBands>
          {d.eras.map((e) => (
            <div key={e.from}>
              <div className={styles.eraName}>{e.name}</div>
              <div className={styles.eraMeta}>{monthYear(e.from)} – {monthYear(e.to)} · {plural(e.plays, 'play')}</div>
              <div className={styles.eraSong}>{e.topTrack.title} <span className={styles.dim}>· {e.topTrack.artist}</span></div>
            </div>
          ))}
        </EraBands>
      </div>
    </>
  )
}

function ComebackCard({ d }: { d: Comeback }) {
  return (
    <>
      <span className="label">The comeback</span>
      <div className={styles.fill}>
        <FitHeadline text={d.title} max={110} />
        <p className={styles.bodyLarge}>{d.artist}</p>
      </div>
      <p className={styles.body}>Gone for {gapText(d.gapDays)}. Then {d.burst} plays in two weeks, in {monthYear(d.cameBackOn)}.</p>
    </>
  )
}

function LostFoundCard({ d }: { d: LastfmLostFound }) {
  const [copied, setCopied] = useState<null | boolean>(null)
  const shown = d.tracks.slice(0, 6)
  const more = d.tracks.length - shown.length
  return (
    <>
      <span className="label">Lost &amp; found</span>
      <FitHeadline text={`${d.tracks.length} songs you forgot`} max={64} style={{ marginTop: 16 }} />
      <div className={styles.fill}>
        <ol className={styles.songList}>
          {shown.map((s, i) => (
            <li key={`${s.title}-${s.artist}`}>
              <span className={styles.songNum}>{i + 1}</span>
              <span><span className={styles.songTitle}>{s.title}</span> <span className={styles.songArtist}>· {s.artist} · {fmt(s.plays)} plays</span></span>
            </li>
          ))}
        </ol>
        {more > 0 && <p className={`${styles.body} ${styles.dim}`}>+ {more} more, none played in a year</p>}
      </div>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={async () => setCopied(await copySongLinks(d.tracks))}>
          {copied ? 'Copied all song links' : `Copy all ${d.tracks.length} song links`}
        </button>
        {copied === false && <p className={styles.body} role="alert">Couldn't reach the clipboard on this device.</p>}
      </div>
    </>
  )
}

function ShareCard({ d, onDigAgain }: { d: LastfmShare; onDigAgain?: () => void }) {
  return (
    <>
      <span className="label">Side B</span>
      <FitHeadline text="Your B-Sides" max={88} style={{ marginTop: 12 }} />
      <div className={styles.cassette}>
        <div className={styles.cassetteTop}><span className="label">B-Sides · Side B</span><span className="label">C90</span></div>
        <div className={styles.reels} aria-hidden="true"><span className={styles.reel} /><span className={styles.reel} /></div>
        {d.gotAway && <div className={styles.cassetteRow}><span className="label">Got away</span><strong>{d.gotAway}</strong></div>}
        {d.comeback && <div className={styles.cassetteRow}><span className="label">The comeback</span><strong>{d.comeback}</strong></div>}
        {d.eras > 0 && <div className={styles.cassetteRow}><span className="label">Eras found</span><strong>{d.eras}</strong></div>}
        <div className={styles.cassetteRow}><span className="label">Songs rescued</span><strong>{d.rescued}</strong></div>
      </div>
      <div className={styles.actions}>
        <ShareButton path="lastfm" rows={[
          ...(d.gotAway ? [{ label: 'The one that got away', value: d.gotAway }] : []),
          ...(d.comeback ? [{ label: 'The comeback', value: d.comeback }] : []),
          ...(d.eras ? [{ label: 'Eras found', value: String(d.eras) }] : []),
          { label: 'Songs rescued', value: String(d.rescued) },
        ]} />
        {onDigAgain && <button type="button" className="btn btn--secondary" onClick={onDigAgain}>Dig again</button>}
      </div>
    </>
  )
}

/** Renders any Last.fm card by id. */
export function renderLastfmCard(card: Card, opts: { onDigAgain?: () => void } = {}) {
  switch (card.id) {
    case 'went-through': return <WentThroughCard d={card.data as LastfmWentThrough} />
    case 'got-away': return <GotAwayCard d={card.data as GotAway} />
    case 'time-capsule': return <TimeCapsuleCard d={card.data as TimeCapsule} />
    case 'eras': return <ErasCard d={card.data as { eras: ListeningEra[] }} />
    case 'comeback': return <ComebackCard d={card.data as Comeback} />
    case 'lost-found': return <LostFoundCard d={card.data as LastfmLostFound} />
    case 'share': return <ShareCard d={card.data as LastfmShare} onDigAgain={opts.onDigAgain} />
    default: return null
  }
}
