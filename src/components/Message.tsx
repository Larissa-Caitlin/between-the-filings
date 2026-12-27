export function Message({ text, failed = false }: { text: string; failed?: boolean }) {
  return (
    <p className="message" role={failed ? 'alert' : 'status'}>
      {text}
    </p>
  )
}
