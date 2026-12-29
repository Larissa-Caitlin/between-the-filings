import { Fragment } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { Chart as ChartData, ChartBar } from '../engine'
import type { ChartName } from '../hooks/useYearPanel'
import { FindingLink } from './Findings'
import { Words } from './Words'

interface Props {
  name: ChartName
  title: string
  hint: string
  chart: ChartData
  /** Marked in both charts. */
  selectedYear: string | null
  /** The selected year's panel, when it opens under its row in this chart. */
  panel: ReactNode
  /** The panel is beside the charts, so the years stand side by side. */
  isBeside: boolean
  onSelect: (year: string, chart: ChartName, button: HTMLElement) => void
  /** The finding behind each marked year that has no full note. */
  links: ReadonlyMap<string, string>
  /** The one full note, when it belongs in this chart. */
  note: { year: string; content: (isLate: boolean) => ReactNode } | null
  /** A year to outline for a moment, because it just changed. */
  outlined: string | null
  /** Shown below the bars, so they stay where they are when it appears. */
  notice?: ReactNode
  /** Comes after the chart. */
  children?: ReactNode
}

export function Chart({ name, title, hint, chart, selectedYear, panel, isBeside, onSelect, links, note, outlined, notice, children }: Props) {
  const position = { '--zero': chart.zero, '--years': chart.bars.length } as CSSProperties
  return (
    <section className={`chart-section ${name}-section`} aria-labelledby={`${name}-title`}>
      <div className="section-head">
        <h2 id={`${name}-title`}>{title}</h2>
        <p className="hint">{hint}</p>
      </div>
      <ol className={`chart ${name}${isBeside ? ' columns' : ''}${chart.zero > 0 ? ' has-losses' : ''}`} style={position}>
        {chart.bars.map((bar, index) => {
          const isSelected = bar.year === selectedYear
          const isOpenHere = isSelected && panel !== null
          const hasNote = note?.year === bar.year
          const isLate = index * 2 >= chart.bars.length - 1
          const findingId = bar.notes.length > 0 ? links.get(bar.year) : undefined
          const state = `${isSelected ? ' selected' : ''}${hasNote ? ' has-note' : ''}${bar.year === outlined ? ' outlined' : ''}`
          return (
            <Fragment key={bar.year}>
              <li id={`${name}-bar-${bar.year}`} className={`bar${state}`}>
                <button
                  type="button"
                  id={`${name}-button-${bar.year}`}
                  {...(isBeside ? { 'aria-pressed': isSelected } : { 'aria-expanded': isOpenHere })}
                  aria-controls={isBeside || isOpenHere ? 'year-panel' : undefined}
                  onClick={(event) => onSelect(bar.year, name, event.currentTarget)}
                >
                  <BarContent bar={bar} notes={findingId === undefined ? bar.notes : bar.notes.slice(1)} />
                </button>
                {findingId !== undefined && (
                  <span className={`bar-mark ${bar.tone}`}>
                    <FindingLink findingId={findingId} label={`${bar.notes[0]}, ${bar.year}`}>
                      {bar.notes[0]}
                    </FindingLink>
                  </span>
                )}
              </li>
              {hasNote && (
                <li className={isLate ? 'bar-note late' : 'bar-note'} style={{ '--place': index } as CSSProperties}>
                  {note.content(isLate)}
                </li>
              )}
              {isOpenHere && <li className="bar-panel">{panel}</li>}
            </Fragment>
          )
        })}
      </ol>
      {notice}
      {children}
    </section>
  )
}

function BarContent({ bar, notes }: { bar: ChartBar; notes: readonly string[] }) {
  const position = { '--from': bar.from, '--to': bar.to } as CSSProperties
  return (
    <span className={`bar-content ${bar.tone}${bar.below ? ' below' : ''}`} style={position}>
      <span className="bar-year">{bar.year}</span>
      <span className="bar-value">
        <Words text={bar.valueText} />
      </span>
      <span className="track" aria-hidden="true">
        <span className="fill" />
      </span>
      {notes.length > 0 && (
        <span className="bar-notes">
          {notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </span>
      )}
    </span>
  )
}
