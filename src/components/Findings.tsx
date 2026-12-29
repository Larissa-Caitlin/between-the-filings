import { Fragment } from 'react'
import type { ReactNode } from 'react'
import { limitList, pageText } from '../engine'
import type { FindingStory, FindingsOverview, SourceReader, SwitchLabel } from '../engine'
import { SourceDetails } from './Sources'
import { Words } from './Words'

/** A switch as the page shows it: the names of both choices, and which one is chosen. */
export interface Choice extends SwitchLabel {
  isOn: boolean
}

interface Props {
  overview: FindingsOverview
  choices: ReadonlyMap<string, Choice>
  sources: SourceReader
  onChoose: (id: string, on: boolean) => void
  /** Null when nothing has been changed. */
  onReset: (() => void) | null
  /** The change bar, when it belongs next to this finding, or to the whole list for null. */
  barFor: (findingId: string | null) => ReactNode
}

export function Findings({ overview, choices, sources, onChoose, onReset, barFor }: Props) {
  return (
    <section aria-labelledby="findings">
      <h2 id="findings" tabIndex={-1}>
        {overview.title}
      </h2>
      {overview.groups.length > 0 && (
        <ul className="counts">
          {overview.groups.map(({ group, title, count }) => (
            <li key={group}>
              <span>{title}</span> <span className="count">{count}</span>
            </li>
          ))}
        </ul>
      )}
      {overview.groups.map(({ group, title, findings }) => {
        const isJudgement = group === 'our-reading'
        const { shown, more } = limitList(findings)
        return (
          <Fragment key={group}>
            <div className="section-head group-head">
              <h3 id={isJudgement ? 'switches' : undefined} tabIndex={isJudgement ? -1 : undefined}>
                {title}
              </h3>
              {isJudgement && onReset && (
                <div className="actions">
                  <button type="button" onClick={onReset}>
                    {pageText.reset}
                  </button>
                </div>
              )}
            </div>
            {isJudgement && choices.size > 0 && <p>{pageText.canDisagree}</p>}
            {isJudgement && barFor(null)}
            <div className="findings">
              {shown.map((finding) =>
                isJudgement ? (
                  <article key={finding.findingId} className="finding">
                    <h4 id={`finding-${finding.findingId}`} tabIndex={-1}>
                      <Words text={finding.title} />
                    </h4>
                    <FindingBody finding={finding} choice={choices.get(finding.findingId)} sources={sources} onChoose={onChoose} />
                    {barFor(finding.findingId)}
                  </article>
                ) : (
                  <details key={finding.findingId} className="finding">
                    <summary id={`finding-${finding.findingId}`}>
                      <h4>
                        <Words text={finding.title} />
                      </h4>
                    </summary>
                    <FindingBody finding={finding} choice={undefined} sources={sources} onChoose={onChoose} />
                  </details>
                ),
              )}
              {more !== null && <p className="more">{more}</p>}
            </div>
          </Fragment>
        )
      })}
    </section>
  )
}

/** Goes to one finding, and opens it if it's closed. */
export function FindingLink({ findingId, label, children }: { findingId: string; label?: string; children: ReactNode }) {
  const id = `finding-${findingId}`
  const open = () => {
    const details = document.getElementById(id)?.closest('details')
    if (details) details.open = true
  }
  return (
    <a className="link" href={`#${encodeURIComponent(id)}`} aria-label={label} onClick={open}>
      {children}
    </a>
  )
}

interface BodyProps {
  finding: FindingStory
  choice: Choice | undefined
  sources: SourceReader
  onChoose: Props['onChoose']
}

function FindingBody({ finding, choice, sources, onChoose }: BodyProps) {
  return (
    <div className="finding-body">
      <div className="finding-parts">
        <dl>
          <div>
            <dt>{pageText.found}</dt>
            <dd>
              <Words text={finding.found.text} />
            </dd>
          </div>
          <div>
            <dt>{pageText.did}</dt>
            <dd>
              <Words text={finding.did.text} />
            </dd>
          </div>
        </dl>
        {choice && (
          <fieldset className="switch">
            <legend>{choice.title}</legend>
            {[true, false].map((on) => (
              <label key={String(on)}>
                <input
                  type="radio"
                  name={`switch-${choice.id}`}
                  checked={choice.isOn === on}
                  onChange={() => onChoose(choice.id, on)}
                />
                <span>{on ? choice.on : choice.off}</span>
              </label>
            ))}
          </fieldset>
        )}
        <SourceDetails refs={finding.sources} sources={sources} />
      </div>
    </div>
  )
}
