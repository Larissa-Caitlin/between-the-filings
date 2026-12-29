import type { ReactNode } from 'react'
import type { ChartChoice } from '../hooks/useChartNote'
import { Words } from './Words'

interface Props {
  choice: ChartChoice
  /** True when the year is in the right half, so the note goes to the left of its line. */
  isLate: boolean
  onChoose: (on: boolean) => void
  /** What the note says, and its link. */
  children: ReactNode
}

/** Two options: the filed figure, and our reading in a note beside it. A line joins the note to its bar. */
export function ChartNote({ choice, isLate, onChoose, children }: Props) {
  const option = (on: boolean) => {
    const { label, value } = on ? choice.reading : choice.filed
    return (
      <label key={String(on)}>
        <input type="radio" name={`chart-switch-${choice.findingId}`} checked={choice.isOn === on} onChange={() => onChoose(on)} />
        <span>
          <span className="amount">
            <Words text={value} />
          </span>
          <span>{label}</span>
        </span>
      </label>
    )
  }
  const filed = <div className="filed-option">{option(false)}</div>
  return (
    <fieldset className="chart-choice">
      <legend className="unseen">{choice.title}</legend>
      {isLate && filed}
      <div className="reading-note">
        {option(true)}
        {children}
      </div>
      {!isLate && filed}
    </fieldset>
  )
}
