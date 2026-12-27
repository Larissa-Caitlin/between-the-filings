import type { SourceReader, StoryText } from '../engine'
import { SourceDetails } from './Sources'
import { Words } from './Words'

interface Props {
  texts: readonly StoryText[]
  sources: SourceReader
  numbered?: boolean
}

/** A list of texts, each with the filings behind it. */
export function Sentences({ texts, sources, numbered = false }: Props) {
  const List = numbered ? 'ol' : 'ul'
  return (
    <List className={numbered ? 'sentences numbered' : 'sentences'}>
      {texts.map((sentence, index) => (
        <li key={index}>
          <p>
            <Words text={sentence.text} />
          </p>
          <SourceDetails refs={sentence.sources} sources={sources} />
        </li>
      ))}
    </List>
  )
}
