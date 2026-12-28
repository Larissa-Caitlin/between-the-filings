import { pageText } from '../engine'
import type { LoadedFile, SkippedNotice, SourceReader, Story } from '../engine'
import { FindingLink } from './Findings'
import { SourceDetails, SourcePanel } from './Sources'
import { Words } from './Words'

interface Props {
  file: LoadedFile
  story: Story
  sources: SourceReader
  /** The text of the link to the findings. Null when there are none. */
  findingsLink: string | null
  /** Null when every record could be read. */
  skipped: SkippedNotice | null
}

export function Headline({ file, story, sources, findingsLink, skipped }: Props) {
  return (
    <>
      <header className="top">
        <p className="company">{file.company ?? pageText.noCompany}</p>
        {file.note && <p className="note">{file.note}</p>}
        <a className="link" href="#another-file">
          {pageText.anotherFile}
        </a>
      </header>
      <p className="about">{pageText.about}</p>
      {skipped && (
        <p className="skipped">
          {skipped.text} <FindingLink findingId={skipped.findingId}>{skipped.link}</FindingLink>
        </p>
      )}
      <section className="opening">
        <div className="opening-parts">
          <div className="headline">
            <h1 tabIndex={-1}>
              <Words text={story.headline.text} />
            </h1>
            {story.headlineLink && (
              <p>
                <FindingLink findingId={story.headlineLink.findingId}>{story.headlineLink.text}</FindingLink>
              </p>
            )}
            <SourceDetails refs={story.headline.sources} sources={sources} />
          </div>
          <div className="key-numbers">
            {story.keyNumbers.map((number, index) => (
              <KeyNumber key={index} number={number} sources={sources} />
            ))}
            {findingsLink !== null && (
              <a className="link" href="#findings">
                {findingsLink}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

function KeyNumber({ number, sources }: { number: Story['keyNumbers'][number]; sources: SourceReader }) {
  const row = (
    <>
      <span className="label">{number.label}</span>
      <span className="value">{number.text}</span>
    </>
  )
  if (number.sources.length === 0) return <p className="key-number">{row}</p>
  return (
    <details className="key-number">
      <summary>{row}</summary>
      <SourcePanel refs={number.sources} sources={sources} />
    </details>
  )
}
