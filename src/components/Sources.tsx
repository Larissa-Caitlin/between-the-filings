import { limitList } from '../engine'
import type { FilingRef, SourceReader } from '../engine'
import { Words } from './Words'

interface Props {
  refs: readonly FilingRef[]
  sources: SourceReader
}

/** A small button naming the filings behind a text. It opens to show what they say. */
export function SourceDetails({ refs, sources }: Props) {
  if (refs.length === 0) return null
  return (
    <details className="source">
      <summary>{sources.label(refs)}</summary>
      <SourcePanel refs={sources.order(refs)} sources={sources} />
    </details>
  )
}

/** What each filing says, in the order given: the filed value, unit, ID and date. */
export function SourcePanel({ refs, sources }: Props) {
  const { shown, more } = limitList(refs)
  return (
    <div className="panel">
      {sources.read(shown).map((filing) => (
        <section key={filing.position} className="filing">
          {/* Not a heading, as it opens under headings of different levels. */}
          <p className="filing-title">{filing.title}</p>
          <dl>
            {filing.rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>
                  <Words text={row.value} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {more !== null && <p>{more}</p>}
    </div>
  )
}
