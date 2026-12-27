import { useState } from 'react'
import { pageText, questionsAsText } from '../engine'
import type { SourceReader, Story } from '../engine'
import { Sentences } from './Sentences'

interface Props {
  story: Story
  sources: SourceReader
}

/** What the filings can't say, and what to ask the company about it. */
export function Questions({ story, sources }: Props) {
  return (
    <>
      {story.cantTell.length > 0 && (
        <section aria-labelledby="cant-tell">
          <h2 id="cant-tell">{pageText.cantTell}</h2>
          <Sentences texts={story.cantTell} sources={sources} />
        </section>
      )}
      {story.questions.length > 0 && (
        <section aria-labelledby="questions">
          <div className="section-head">
            <h2 id="questions">{pageText.questions}</h2>
            <CopyButton text={questionsAsText(story)} />
          </div>
          <Sentences texts={story.questions} sources={sources} numbered />
        </section>
      )}
    </>
  )
}

function CopyButton({ text }: { text: string }) {
  // Remembers what was copied, so the message goes away if a switch changes the questions.
  const [result, setResult] = useState<{ text: string; message: string } | null>(null)
  const copy = async () => {
    let message: string = pageText.copied
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      message = pageText.copyFailed
    }
    setResult({ text, message })
  }
  return (
    <div className="actions copy">
      <button type="button" onClick={copy}>
        {pageText.copyQuestions}
      </button>
      <p role="status">{result?.text === text ? result.message : ''}</p>
    </div>
  )
}
