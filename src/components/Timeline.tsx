import { Fragment, useRef } from 'react'
import type { ReactNode } from 'react'
import { pageText } from '../engine'
import type { Chart, ChartBar, SourceReader, Story } from '../engine'
import { Sentences } from './Sentences'
import { Words } from './Words'

interface Props {
  story: Story
  charts: { revenue: Chart; profit: Chart }
  sources: SourceReader
  /** A year, or 'unplaced', to outline for a moment, because it just changed. */
  outlined: string | null
  /** The change bar, when it belongs next to this year, or to the unplaced list. */
  barFor: (place: string) => ReactNode
}

export function Timeline({ story, charts, sources, outlined, barFor }: Props) {
  const list = useRef<HTMLDivElement>(null)
  const setAll = (open: boolean) => {
    for (const year of list.current?.querySelectorAll<HTMLDetailsElement>('details.year') ?? []) year.open = open
  }
  return (
    <>
      {story.years.length > 0 && (
        <section aria-labelledby="years-title">
          <div className="section-head">
            <h2 id="years-title">{pageText.years}</h2>
            <div className="actions">
              <button type="button" onClick={() => setAll(true)}>
                {pageText.openAll}
              </button>
              <button type="button" onClick={() => setAll(false)}>
                {pageText.closeAll}
              </button>
            </div>
          </div>
          <div className="years" ref={list}>
            {story.years.map((year, index) => (
              <Fragment key={year.year}>
                <details id={`year-${year.year}`} className={outlined === year.year ? 'year outlined' : 'year'}>
                  <summary>
                    <span className="year-name">{year.year}</span>
                    <h3>
                      <Words text={year.title} />
                    </h3>
                    <YearFigures revenue={charts.revenue.bars[index]} profit={charts.profit.bars[index]} />
                    {year.events.length > 0 && (
                      <span className="year-events">
                        {year.events.map((event, place) => (
                          <span key={place}>
                            <Words text={event.text} />
                          </span>
                        ))}
                      </span>
                    )}
                  </summary>
                  <Sentences texts={year.sentences} sources={sources} />
                </details>
                {barFor(year.year)}
              </Fragment>
            ))}
          </div>
        </section>
      )}
      {story.unplacedEvents.length > 0 && (
        <section className={outlined === 'unplaced' ? 'unplaced outlined' : 'unplaced'} aria-labelledby="unplaced">
          <h2 id="unplaced" tabIndex={-1}>
            {pageText.unplaced}
          </h2>
          <Sentences texts={story.unplacedEvents} sources={sources} />
          {barFor('unplaced')}
        </section>
      )}
    </>
  )
}

/** The year's two figures, with any mark. A year with no figures says so in its title. */
function YearFigures({ revenue, profit }: { revenue: ChartBar | undefined; profit: ChartBar | undefined }) {
  const hasRevenue = revenue && revenue.sources.length > 0
  const hasProfit = profit && profit.sources.length > 0
  if (!hasRevenue && !hasProfit) return null
  const main = hasRevenue ? revenue : profit
  return (
    <span className="year-figures">
      {hasRevenue && (
        <span>
          {pageText.revenue} {revenue.valueText}
        </span>
      )}
      {hasProfit && <span className={profit.below ? 'loss-text' : undefined}>{profit.valueText}</span>}
      {main?.notes[0] && <span className={`mark ${main.tone}`}>{main.notes[0]}</span>}
    </span>
  )
}
