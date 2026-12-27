import { pageText } from '../engine'
import type { LoadedFile, SourceReader, Story } from '../engine'
import { SourceDetails, SourcePanel } from './Sources'
import { Words } from './Words'

interface Props {
  file: LoadedFile
  story: Story
  sources: SourceReader
}

export function Headline({ file, story, sources }: Props) {
  return (
    <>
      <header className="top">
        <p className="company">{file.company ?? pageText.noCompany}</p>
        {file.note && <p className="note">{file.note}</p>}
      </header>
      <section className="opening">
        <div className="headline">
          <h1>
            <Words text={story.headline.text} />
          </h1>
          <SourceDetails refs={story.headline.sources} sources={sources} />
        </div>
        <div className="key-numbers">
          {story.keyNumbers.map((number) => (
            <KeyNumber key={number.label} number={number} sources={sources} />
          ))}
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
