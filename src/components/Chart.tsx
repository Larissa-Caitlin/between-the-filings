import { Fragment, useState } from 'react'
import type { CSSProperties } from 'react'
import type { Chart as ChartData, ChartBar, SourceReader } from '../engine'
import { SourcePanel } from './Sources'
import { Words } from './Words'

interface Props {
  name: 'revenue' | 'profit'
  title: string
  hint: string
  chart: ChartData
  sources: SourceReader
}

export function Chart({ name, title, hint, chart, sources }: Props) {
  const [openYear, setOpenYear] = useState<string | null>(null)
  const position = { '--zero': chart.zero, '--years': chart.bars.length } as CSSProperties
  return (
    <section className="chart-section" aria-labelledby={`${name}-title`}>
      <h2 id={`${name}-title`}>{title}</h2>
      <p className="hint">{hint}</p>
      <ol className={`chart ${name}${chart.manyYears ? ' many' : ''}${chart.zero > 0 ? ' has-losses' : ''}`} style={position}>
        {chart.bars.map((bar) => {
          const panelId = `${name}-${bar.year}`
          const isOpen = openYear === bar.year
          if (bar.sources.length === 0) {
            return (
              <li key={bar.year} className="bar">
                <BarContent bar={bar} />
              </li>
            )
          }
          return (
            <Fragment key={bar.year}>
              <li className="bar">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenYear(isOpen ? null : bar.year)}
                >
                  <BarContent bar={bar} />
                </button>
              </li>
              {/* Always in the page, so it can be found and printed. */}
              <li id={panelId} className="bar-panel" hidden={!isOpen}>
                <SourcePanel refs={bar.sources} sources={sources} />
              </li>
            </Fragment>
          )
        })}
      </ol>
    </section>
  )
}

function BarContent({ bar }: { bar: ChartBar }) {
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
      {bar.notes.length > 0 && (
        <span className="bar-notes">
          {bar.notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </span>
      )}
    </span>
  )
}
