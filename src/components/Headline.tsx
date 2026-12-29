import { useLayoutEffect, useRef, useState } from 'react'
import { pageText } from '../engine'
import type { LoadedFile, SkippedNotice, SourceReader, Story } from '../engine'
import { FindingLink } from './Findings'
import { SourceDetails, SourcePanel } from './Sources'
import { Words } from './Words'

interface PageTopProps {
  file: LoadedFile
  /** Null when every record could be read. */
  skipped: SkippedNotice | null
}

/** The company, the file's note, and anything the reader should know first. */
export function PageTop({ file, skipped }: PageTopProps) {
  return (
    <>
      <header className="top">
        <p className="company">{file.company ?? pageText.noCompany}</p>
        {file.note && <FileNote text={file.note} />}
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
    </>
  )
}

interface Props {
  story: Story
  sources: SourceReader
  /** The headline before the last change. A sentence it didn't have is underlined for a moment. */
  before: string | null
}

export function Headline({ story, sources, before }: Props) {
  const old = before === null ? null : splitSentences(before)
  return (
    <section className="headline">
      <h1 tabIndex={-1}>
        {splitSentences(story.headline.text).map((sentence, index) => (
          <span key={index} className={old && !old.includes(sentence) ? 'sentence changed' : 'sentence'}>
            <Words text={sentence} />
          </span>
        ))}
      </h1>
      <div className="headline-links">
        {story.headlineLink && <FindingLink findingId={story.headlineLink.findingId}>{story.headlineLink.text}</FindingLink>}
        <SourceDetails refs={story.headline.sources} sources={sources} />
      </div>
    </section>
  )
}

/** Keeps the space after each sentence, so joining the parts gives the text unchanged. */
function splitSentences(text: string): string[] {
  return text.split(/(?<=\. )(?=[A-Z])/)
}

interface KeyNumbersProps {
  story: Story
  sources: SourceReader
  /** The text of the link to the findings. Null when there are none. */
  findingsLink: string | null
}

export function KeyNumbers({ story, sources, findingsLink }: KeyNumbersProps) {
  return (
    <div className="key-room">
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
      <SourcePanel refs={sources.order(number.sources)} sources={sources} />
    </details>
  )
}

const NOTE_LINES = 2

/** The file's own note. One that runs past two lines is cut short, with a button to show the rest. */
function FileNote({ text }: { text: string }) {
  const note = useRef<HTMLParagraphElement>(null)
  const [isLong, setIsLong] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  // How many lines it takes depends on the width, the text size and the font.
  useLayoutEffect(() => {
    const element = note.current
    if (!element) return
    const update = () => setIsLong(element.scrollHeight > parseFloat(getComputedStyle(element).lineHeight) * (NOTE_LINES + 0.5))
    update()
    void document.fonts.ready.then(update)
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="note">
      {/* The whole text is always in the page, so it can be found and printed. */}
      <p ref={note} className={isOpen ? undefined : 'short'}>
        {text}
      </p>
      {isLong && (
        <button type="button" className="link" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? pageText.shortNote : pageText.wholeNote}
        </button>
      )}
    </div>
  )
}
