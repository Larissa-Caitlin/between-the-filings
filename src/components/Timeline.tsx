import { useRef } from 'react'
import { pageText } from '../engine'
import type { Chart, ChartBar, SourceReader, Story, StoryText } from '../engine'
import { SourceDetails } from './Sources'
import { Words } from './Words'

interface Props {
  story: Story
  charts: { revenue: Chart; profit: Chart }
  sources: SourceReader
}

export function Timeline({ story, charts, sources }: Props) {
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
              <details key={year.year} className="year">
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
            ))}
          </div>
        </section>
      )}
      {story.unplacedEvents.length > 0 && (
        <section className="unplaced" aria-labelledby="unplaced-title">
          <h2 id="unplaced-title">{pageText.unplaced}</h2>
          <Sentences texts={story.unplacedEvents} sources={sources} />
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

function Sentences({ texts, sources }: { texts: readonly StoryText[]; sources: SourceReader }) {
  return (
    <ul className="sentences">
      {texts.map((sentence, index) => (
        <li key={index}>
          <p>
            <Words text={sentence.text} />
          </p>
          <SourceDetails refs={sentence.sources} sources={sources} />
        </li>
      ))}
    </ul>
  )
}
