/** Marks words the AI really wrote. Never put it on a fallback line. */
export function AiLabel() {
  return (
    <span className="rounded-full bg-well px-2 py-0.5 text-[0.6875rem] font-semibold tracking-wide text-secondary-foreground shadow-[0_0_0_1px_var(--hairline)]">
      <span aria-hidden>AI</span>
      <span className="sr-only">Written by AI</span>
    </span>
  )
}
