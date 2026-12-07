import { useState } from 'react'
import type { Card } from '../story/types'
import { COUNTRY_NAMES } from '../data/charts'
import type {
  ChartsShareData, ChristmasData, ErasData, LostFoundData, SummerData, WentThroughData,
} from '../insights/charts'
import { copySongLinks } from '../share/links'
import { ShareButton } from '../share/ShareButton'
import { FitHeadline } from './FitHeadline'
import { CountUp } from './CountUp'
import { EraBands } from './EraBands'
import styles from './Cards.module.css'

const weeksLabel = (n: number) => `${n} ${n === 1 ? 'week' : 'weeks'} at number 1`

function WentThroughCard({ d }: { d: WentThroughData }) {
  return (
    <>
      <span className="label">We went through</span>
      <div className={styles.fill}>
        <CountUp className={styles.stat} to={d.weeks} />
        <FitHeadline text={`weeks of ${COUNTRY_NAMES[d.country]} charts`} max={64} />
        <p className={styles.bodyLarge}>
          Every number 1 from when you were {d.fromAge} to {d.toAge}.
          {d.moved && <> We switched to the {COUNTRY_NAMES[d.moved.country]} chart when you moved in {d.moved.year}.</>}
        </p>
      </div>
      <p className={`${styles.body} ${styles.dim}`}>Tap to start digging →</p>
    </>
  )
}

function SummerCard({ d }: { d: SummerData }) {
  return (
    <>
      <span className="label">The summer you were 13 · {d.year}</span>
      <div className={styles.fill}>
        <FitHeadline text={d.song.title} max={110} />
        <p className={styles.bodyLarge}>{d.song.artist}</p>
      </div>
      <p className={styles.body}>{weeksLabel(d.song.weeks)}. It was everywhere that summer.</p>
    </>
  )
}

function ChristmasCard({ d }: { d: ChristmasData }) {
  return (
    <>
      <span className="label">{d.trueChristmasNumber1 ? 'Christmas number 1' : 'Number 1 at Christmas'} · age 15</span>
      <div className={styles.fill}>
        <FitHeadline text={d.song.title} max={110} />
        <p className={styles.bodyLarge}>{d.song.artist}</p>
      </div>
      <p className={styles.body}>Christmas {d.year}. <span className={styles.accent}>{weeksLabel(d.song.weeks)}.</span></p>
    </>
  )
}

function ErasCard({ d }: { d: ErasData }) {
  return (
    <>
      <span className="label">Your soundtrack years</span>
      <div className={styles.fill}>
        <EraBands>
          {d.eras.map((e) => (
            <div key={e.fromAge}>
              <div className={styles.eraName}>{e.name}</div>
              <div className={styles.eraMeta}>Ages {e.fromAge}–{e.toAge} · {e.fromYear}–{e.toYear}</div>
              <div className={styles.eraSong}>{e.anthem.title} <span className={styles.dim}>· {e.anthem.artist}</span></div>
            </div>
          ))}
        </EraBands>
      </div>
    </>
  )
}

function LostFoundCard({ d }: { d: LostFoundData }) {
  const [copied, setCopied] = useState<null | boolean>(null)
  const shown = d.songs.slice(0, 6)
  const more = d.songs.length - shown.length
  return (
    <>
      <span className="label">Lost &amp; found</span>
      <FitHeadline text={`${d.songs.length} songs you forgot`} max={64} style={{ marginTop: 16 }} />
      <div className={styles.fill}>
        <ol className={styles.songList}>
          {shown.map((s, i) => (
            <li key={`${s.title}-${s.artist}`}>
              <span className={styles.songNum}>{i + 1}</span>
              <span><span className={styles.songTitle}>{s.title}</span> <span className={styles.songArtist}>· {s.artist}</span></span>
            </li>
          ))}
        </ol>
        {more > 0 && <p className={`${styles.body} ${styles.dim}`}>+ {more} more from when you were {d.fromAge}–{d.toAge}</p>}
      </div>
      <div className={styles.actions}>
        <button type="button" className="btn" onClick={async () => setCopied(await copySongLinks(d.songs))}>
          {copied ? 'Copied all song links' : `Copy all ${d.songs.length} song links`}
        </button>
        {copied === false && <p className={styles.body} role="alert">Couldn't reach the clipboard on this device.</p>}
      </div>
    </>
  )
}

function ChartsShareCard({ d, onLastfm, onDigAgain }: { d: ChartsShareData; onLastfm?: () => void; onDigAgain?: () => void }) {
  return (
    <>
      <span className="label">Side B</span>
      <FitHeadline text="Your B-Sides" max={88} style={{ marginTop: 12 }} />
      <div className={styles.cassette}>
        <div className={styles.cassetteTop}><span className="label">B-Sides · Side B</span><span className="label">C90</span></div>
        <div className={styles.reels} aria-hidden="true"><span className={styles.reel} /><span className={styles.reel} /></div>
        {d.summer && <div className={styles.cassetteRow}><span className="label">At 13</span><strong>{d.summer.title}</strong></div>}
        {d.christmas && <div className={styles.cassetteRow}><span className="label">Christmas at 15</span><strong>{d.christmas.title}</strong></div>}
        {d.era && <div className={styles.cassetteRow}><span className="label">Your era</span><strong>{d.era}</strong></div>}
        <div className={styles.cassetteRow}><span className="label">Songs rescued</span><strong>{d.rescued}</strong></div>
      </div>
      <div className={styles.actions}>
        <ShareButton path="charts" rows={[
          ...(d.summer ? [{ label: 'At 13', value: d.summer.title }] : []),
          ...(d.christmas ? [{ label: 'Christmas at 15', value: d.christmas.title }] : []),
          ...(d.era ? [{ label: 'My era', value: d.era }] : []),
          { label: 'Songs rescued', value: String(d.rescued) },
        ]} />
        {onLastfm ? (
          <button type="button" className="btn btn--secondary" onClick={onLastfm}>Get my real B-Sides with Last.fm</button>
        ) : onDigAgain && (
          <button type="button" className="btn btn--secondary" onClick={onDigAgain}>Dig again</button>
        )}
      </div>
    </>
  )
}

/** Renders any charts-path card by id. */
export function renderChartsCard(card: Card, opts: { onLastfm?: () => void; onDigAgain?: () => void } = {}) {
  switch (card.id) {
    case 'went-through': return <WentThroughCard d={card.data as WentThroughData} />
    case 'summer-13': return <SummerCard d={card.data as SummerData} />
    case 'christmas-15': return <ChristmasCard d={card.data as ChristmasData} />
    case 'eras': return <ErasCard d={card.data as ErasData} />
    case 'lost-found': return <LostFoundCard d={card.data as LostFoundData} />
    case 'share': return <ChartsShareCard d={card.data as ChartsShareData} onLastfm={opts.onLastfm} onDigAgain={opts.onDigAgain} />
    default: return null
  }
}
