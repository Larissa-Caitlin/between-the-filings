import { Component } from 'react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  next: string
  actionLabel: string
  onAction: () => void
}

/** Says what went wrong, what to do next, and offers a way out. */
export function Message({ title, next, actionLabel, onAction }: Props) {
  return (
    <section className="message" role="alert">
      <h1 tabIndex={-1}>{title}</h1>
      <p>{next}</p>
      <div className="actions">
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      </div>
    </section>
  )
}

/** Shows a message if a file breaks the page, so it's never blank. */
export class SafetyNet extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
